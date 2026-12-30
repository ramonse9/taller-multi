import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PermissionCode } from '../../permissions/permission.types';
import { hasPermission, ORDER_PAYMENT_PERMISSIONS } from '../../permissions/permission-policies';
import { operationalEditBlock, orderReadAccess } from './order-access';
import { OrderStatus } from './dto/order.dto';
import { orderTransitions } from './order-rules';

export interface HistoryTracking {
  operationalStatusEnabled: boolean;
  paymentEnabled: boolean;
}

// The optional Historial collection status belongs only to simple orders.
// A service plan can still consult previously recorded statuses after an upgrade.
export function canReadHistoryPayment(user: AuthenticatedUser, settings: HistoryTracking) {
  return settings.paymentEnabled || orderReadAccess(user).service;
}

export async function historyTracking(
  runner: QueryRunner,
  user: AuthenticatedUser,
): Promise<HistoryTracking> {
  const [settings] = await runner.manager.query<HistoryTracking[]>(
    `SELECT history_track_operational_status AS "operationalStatusEnabled", history_track_payment AS "paymentEnabled"
     FROM public.company_subscriptions WHERE company_id=$1 AND status='active' FOR SHARE`,
    [user.companyId],
  );
  if (!settings) throw new ForbiddenException('Suscripción inactiva');
  return settings;
}
export function assertHistoryFilters(
  settings: HistoryTracking,
  query: { status?: unknown; paymentStatus?: unknown },
): void {
  if (!settings.operationalStatusEnabled && query.status !== undefined)
    throw new BadRequestException(
      'El seguimiento del estatus está desactivado; no se permite filtrar por estatus',
    );
  if (!settings.paymentEnabled && query.paymentStatus !== undefined)
    throw new BadRequestException(
      'El seguimiento del pago está desactivado; no se permite filtrar por pago',
    );
}
export function historyActions(
  user: AuthenticatedUser,
  settings: HistoryTracking,
  status: OrderStatus | null,
) {
  const has = (permission: PermissionCode) => hasPermission(user, permission);
  return {
    edit:
      operationalEditBlock(user, {
        mode: 'simple',
        status,
        operationalStatusEnabled: settings.operationalStatusEnabled,
      }) === null,
    changePayment: settings.paymentEnabled && ORDER_PAYMENT_PERMISSIONS.some(has),
    allowedStatuses:
      settings.operationalStatusEnabled && has('orders.change_status')
        ? (status === null ? Object.values(OrderStatus) : orderTransitions[status]).filter(
            (s) => s !== OrderStatus.Cancelled || has('orders.cancel'),
          )
        : [],
  };
}
