import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { hasPermission } from '../../permissions/permission-policies';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import {
  OrderAssignmentSettings,
  SubscriptionSummary,
} from '../../subscriptions/subscription.types';
import { OrderStatus } from './dto/order.dto';

export const ORDER_FEATURES = ['history_orders', 'service_orders'] as const;

function activeOrders(user: AuthenticatedUser) {
  const plan = user.subscription;
  if (
    user.mustChangePassword ||
    !user.companyId ||
    !plan?.usable ||
    plan.companyId !== user.companyId ||
    !ORDER_FEATURES.some((feature) => plan.features.includes(feature))
  )
    return null;
  return plan;
}

function workshopOrders(user: AuthenticatedUser) {
  if (user.role === PlatformRole.Worker || user.role === PlatformRole.PlatformAdmin) return null;
  return activeOrders(user);
}

// Only active service plans may use the monetary table as a full order.
// History can still use its dedicated, limited projection of a past service.
function allowsServiceOrders(plan: SubscriptionSummary) {
  return plan.planCode !== 'history' && plan.features.includes('service_orders');
}

export function serviceOrderAccess(user: AuthenticatedUser) {
  const plan = workshopOrders(user);
  if (!plan || !allowsServiceOrders(plan))
    throw new ForbiddenException('El plan actual no permite operar órdenes de servicio');
  const inventory = plan.features.includes('inventory');
  return {
    inventory,
    viewInventory: inventory && hasPermission(user, 'inventory.view'),
    billing:
      (plan.features.includes('invoicing') || plan.readOnlyFeatures.includes('invoicing')) &&
      hasPermission(user, 'invoices.view'),
  };
}

// A visit from either modality can appear in the mixed history. Full service
// order data, including its payment flag, requires the current service feature.
export function orderReadAccess(user: AuthenticatedUser) {
  const plan = workshopOrders(user);
  const history = !!plan && hasPermission(user, 'orders.view');
  return {
    history,
    service: history && allowsServiceOrders(plan),
  };
}

export function assertOrderRead(user: AuthenticatedUser, scope: 'history' | 'service') {
  const access = orderReadAccess(user);
  if (!access[scope])
    throw new ForbiddenException('No tienes permiso para consultar estas órdenes');
  return access;
}

export function canViewAdminObservations(user: AuthenticatedUser): boolean {
  return (
    (user.role === PlatformRole.CompanyAdmin || user.role === PlatformRole.Admin) &&
    hasPermission(user, 'orders.view')
  );
}

type OperationalOrder =
  | { mode: 'simple'; status: OrderStatus | null; operationalStatusEnabled: boolean }
  | { mode: 'monetary'; status: OrderStatus; isPaid: boolean; view?: 'service_history' };

// Shared by the actions displayed in history and the write under the order lock.
// An untracked simple order can retain an old status and payment in storage.
export function operationalEditBlock(user: AuthenticatedUser, order: OperationalOrder) {
  const plan = workshopOrders(user);
  if (!plan || !hasPermission(user, 'orders.edit')) return 'forbidden';
  if (order.mode === 'simple') {
    return order.operationalStatusEnabled &&
      order.status !== null &&
      order.status !== OrderStatus.InProgress
      ? 'closed'
      : null;
  }
  // A history correction must never grant permission to use the full service PATCH.
  if (order.view === 'service_history') {
    if (plan.planCode !== 'history' || !plan.features.includes('history_orders'))
      return 'forbidden';
  } else if (!allowsServiceOrders(plan)) return 'forbidden';
  if (order.status !== OrderStatus.InProgress) return 'closed';
  return order.isPaid ? 'paid' : null;
}

export function assertOperationalEdit(user: AuthenticatedUser, order: OperationalOrder) {
  const block = operationalEditBlock(user, order);
  if (
    order.mode === 'monetary' &&
    order.view === 'service_history' &&
    (block === 'paid' || block === 'closed')
  ) {
    throw new BadRequestException('Esta orden no permite modificar los datos del servicio');
  }
  switch (block) {
    case 'forbidden':
      throw new ForbiddenException('No tienes permiso para modificar esta orden');
    case 'closed':
      throw new BadRequestException(
        order.mode === 'simple'
          ? 'Reabre la orden para editar sus datos'
          : 'La orden ya no permite modificar sus datos o conceptos',
      );
    case 'paid':
      throw new BadRequestException('Marca la orden como pendiente antes de modificarla');
  }
}

// Payment and completion do not prevent assignment. Use the stored status even
// when the current plan hides operational tracking.
export function assertOrderAssignment(
  user: AuthenticatedUser,
  settings: OrderAssignmentSettings,
  status: OrderStatus | null,
) {
  if (!settings.enabled)
    throw new ForbiddenException('La asignación de órdenes está deshabilitada');
  if (!workshopOrders(user) || !hasPermission(user, 'orders.edit'))
    throw new ForbiddenException('Permiso requerido: orders.edit');
  if (status === OrderStatus.Cancelled)
    throw new BadRequestException('No se puede asignar una orden cancelada');
}

// Never take a worker identifier or a modality from the request. Keep the
// assignment predicate inside the locking query, including on observation writes.
export function workerOrderScope(
  user: AuthenticatedUser,
  settings: OrderAssignmentSettings,
  employeeId: string | null,
) {
  const plan = activeOrders(user);
  if (
    user.role !== PlatformRole.Worker ||
    !plan ||
    !settings.enabled ||
    !settings.workerAccessEnabled ||
    !employeeId
  ) {
    throw new UnauthorizedException('Acceso de trabajador inactivo');
  }
  // The current plan controls the projection, never which assignments exist.
  return { employeeId, historyOnly: !allowsServiceOrders(plan) };
}

// Only evaluate status after locking an order assigned to the current worker.
export function canCaptureObservations(status: OrderStatus | null) {
  return status === null || status === OrderStatus.InProgress || status === OrderStatus.Completed;
}

export function assertObservationCapture(status: OrderStatus | null) {
  if (!canCaptureObservations(status))
    throw new BadRequestException('No se pueden agregar observaciones a una orden cancelada');
}
