import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { AdminRequestedSupplyDto } from './dto/requested-supply.dto';

export const supplyColumns = `id::text, description, quantity::text, unit,
  created_by_name AS "createdByName", created_at AS "createdAt"`;

export function supplyOrderColumn(simple: boolean) {
  return simple ? 'history_order_id' : 'service_order_id';
}

export function supplyList(schema: string, simple: boolean, admin = false) {
  const identity = admin
    ? ', created_by_user_id AS "createdByUserId", created_by_employee_id AS "createdByEmployeeId"'
    : '';
  return `SELECT ${supplyColumns}${identity}
          FROM ${schema}.order_supply_requests r
          WHERE ${supplyOrderColumn(simple)} = $1 ORDER BY r.id`;
}

export async function adminSupplyDetails(
  runner: QueryRunner,
  schema: string,
  user: AuthenticatedUser,
  orderId: string,
  mode: 'simple' | 'monetary',
) {
  // Detail is also returned by writes, whose permissions can differ from orders.view.
  if (
    user.role !== PlatformRole.CompanyAdmin &&
    !(user.role === PlatformRole.Admin && user.permissions.includes('orders.view'))
  )
    return {};

  const requestedSupplies = await runner.manager.query<AdminRequestedSupplyDto[]>(
    supplyList(schema, mode === 'simple', true),
    [orderId],
  );
  return { requestedSupplies };
}
