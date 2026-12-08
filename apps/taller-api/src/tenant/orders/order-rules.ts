import { ForbiddenException, UnprocessableEntityException } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { OrderStatus } from './dto/order.dto';

export const orderTransitions: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.InProgress]: [OrderStatus.Completed, OrderStatus.Cancelled],
  [OrderStatus.Completed]: [OrderStatus.InProgress, OrderStatus.Cancelled],
  [OrderStatus.Cancelled]: [OrderStatus.InProgress],
};

export async function validateCustomerVehicle(
  runner: QueryRunner,
  schema: string,
  customerId: string,
  vehicleId: string,
): Promise<void> {
  const rows = (await runner.query(
    `SELECT 1
       FROM ${schema}.customers customer
       JOIN ${schema}.vehicles vehicle
         ON vehicle.id = $2 AND vehicle.customer_id = customer.id AND vehicle.is_active = TRUE
       WHERE customer.id = $1 AND customer.is_active = TRUE FOR SHARE OF customer, vehicle`,
    [customerId, vehicleId],
  )) as unknown[];
  if (!rows[0]) {
    throw new UnprocessableEntityException(
      'El cliente y el vehículo deben estar activos, y el vehículo debe pertenecer al cliente',
    );
  }
}

export function orderSearchPattern(search: string): string {
  return `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`;
}

/** The general search retains its existing length rules; only serial matches use 3–17. */
export function serialSearchPattern(search: string): string | null {
  const term = search.trim();
  return term.length >= 3 && term.length <= 17 ? orderSearchPattern(term) : null;
}

// Serialize creation with plan changes so an order always uses the authorized modality.
export async function assertOrderCreationFeature(
  runner: QueryRunner,
  companyId: string | null,
  feature: 'service_orders' | 'history_orders',
): Promise<void> {
  const rows = await runner.manager.query<unknown[]>(
    `SELECT 1 FROM public.company_subscriptions subscription
     JOIN public.subscription_plan_features capability ON capability.plan_code = subscription.plan_code
     WHERE subscription.company_id = $1 AND subscription.status = 'active'
       AND capability.feature_code = $2 AND NOT capability.read_only FOR SHARE OF subscription`,
    [companyId, feature],
  );
  if (!rows.length)
    throw new ForbiddenException('El plan no permite crear esta modalidad de orden');
}
