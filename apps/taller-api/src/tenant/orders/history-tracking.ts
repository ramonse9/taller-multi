import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PermissionCode } from '../../permissions/permission.types';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { OrderStatus } from './dto/order.dto';
import { orderTransitions } from './order-rules';

export interface HistoryTracking {
  operationalStatusEnabled: boolean;
  paymentEnabled: boolean;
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
  const has = (permission: PermissionCode) =>
    user.role === PlatformRole.CompanyAdmin ||
    user.role === PlatformRole.PlatformAdmin ||
    user.permissions.includes(permission);
  return {
    edit:
      has('orders.edit') &&
      (!settings.operationalStatusEnabled || status === null || status === OrderStatus.InProgress),
    changePayment: settings.paymentEnabled && (has('orders.edit') || has('orders.manage_payment')),
    allowedStatuses:
      settings.operationalStatusEnabled && has('orders.change_status')
        ? (status === null ? Object.values(OrderStatus) : orderTransitions[status]).filter(
            (s) => s !== OrderStatus.Cancelled || has('orders.cancel'),
          )
        : [],
  };
}
