import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { AdminOrderObservationDto } from './dto/order-observation.dto';

export const observationColumns = `id::text, observation,
  created_by_name AS "createdByName", created_at AS "createdAt"`;

export function observationOrderColumn(simple: boolean) {
  return simple ? 'history_order_id' : 'service_order_id';
}

export function assigneeObservationsSql(
  schema: string,
  alias: 'o' | 'service_order',
  mode: 'simple' | 'monetary' | 'mixed',
  metric: 'own' | 'count' = 'own',
): string {
  const query = (simple: boolean) => {
    const from = `FROM ${schema}.order_observations r
      WHERE r.${observationOrderColumn(simple)} = ${alias}.id`;
    return metric === 'count'
      ? `(SELECT count(*)::int ${from})`
      : `EXISTS (SELECT 1 ${from} AND r.created_by_employee_id = ${alias}.assignee_id)`;
  };
  return mode === 'mixed'
    ? `CASE WHEN ${alias}.mode = 'simple' THEN ${query(true)} ELSE ${query(false)} END`
    : query(mode === 'simple');
}

export function canViewAdminObservations(user: AuthenticatedUser): boolean {
  return (
    user.role === PlatformRole.CompanyAdmin ||
    (user.role === PlatformRole.Admin && user.permissions.includes('orders.view'))
  );
}

export function observationList(schema: string, simple: boolean, admin = false) {
  const identity = admin
    ? ', created_by_user_id AS "createdByUserId", created_by_employee_id AS "createdByEmployeeId"'
    : '';
  return `SELECT ${observationColumns}${identity}
          FROM ${schema}.order_observations r
          WHERE ${observationOrderColumn(simple)} = $1 ORDER BY r.id`;
}

export async function adminObservationDetails(
  runner: QueryRunner,
  schema: string,
  user: AuthenticatedUser,
  orderId: string,
  mode: 'simple' | 'monetary',
) {
  // Detail is also returned by writes, whose permissions can differ from orders.view.
  if (!canViewAdminObservations(user)) return {};

  const observations = await runner.manager.query<AdminOrderObservationDto[]>(
    observationList(schema, mode === 'simple', true),
    [orderId],
  );
  return { observations };
}
