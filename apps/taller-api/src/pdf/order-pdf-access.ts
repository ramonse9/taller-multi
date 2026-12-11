import { applyDecorators, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles';
import { PermissionGuard, RequiresPermissions } from '../permissions/permission.guard';
import { PermissionCode } from '../permissions/permission.types';
import { PlatformRole } from '../platform-users/entities/platform-user.entity';
import {
  RequiresAnyFeature,
  RequiresFeature,
  SubscriptionGuard,
} from '../subscriptions/subscription.guard';
import { SubscriptionFeature } from '../subscriptions/subscription.types';

export type OrderPdfScope = 'order' | 'vehicle-history' | 'customer-history';

export const ORDER_PDF_ROLES = [
  PlatformRole.CompanyAdmin,
  PlatformRole.Admin,
  PlatformRole.User,
] as const;

export const ORDER_PDF_FEATURES = [
  'history_orders',
  'service_orders',
] as const satisfies readonly SubscriptionFeature[];

export function orderPdfPermissions(scope: OrderPdfScope): PermissionCode[] {
  return scope === 'order' ? ['orders.view'] : ['orders.view', 'vehicles.view'];
}

/**
 * Apply to a dedicated PDF controller so unrelated controller-level feature
 * requirements cannot exclude Historial. The associated-client summary uses
 * the same history scope as its PDF.
 */
export function OrderPdfAccess(scope: OrderPdfScope) {
  return applyDecorators(
    UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard, PermissionGuard),
    Roles(...ORDER_PDF_ROLES),
    RequiresAnyFeature(...ORDER_PDF_FEATURES),
    RequiresPermissions(...orderPdfPermissions(scope)),
    ...(scope === 'order' ? [] : [RequiresFeature('vehicle_history')]),
  );
}
