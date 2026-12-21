import { EntityManager, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../database/schema-name';

export async function activeWorkerEmployee(
  manager: EntityManager,
  userId: string,
  companyId: string,
  schema: string,
): Promise<string | null> {
  const [worker] = await manager.query<Array<{ id: string }>>(
    `SELECT e.id FROM public.users u
     JOIN ${quoteIdentifier(schema)}.employees e ON e.id = u.worker_employee_id
     WHERE u.id = $1 AND u.company_id = $2 AND u.role = 'worker' AND u.is_active AND e.is_active`,
    [userId, companyId],
  );
  return worker?.id ?? null;
}

export async function disableWorkerAccounts(
  runner: QueryRunner,
  companyId: string,
  employeeId?: string,
): Promise<void> {
  await runner.query(
    `UPDATE public.users SET is_active = false, updated_at = now()
     WHERE company_id = $1 AND role = 'worker' AND is_active
       AND ($2::uuid IS NULL OR worker_employee_id = $2)`,
    [companyId, employeeId ?? null],
  );
  // Both bearer and refresh validation check the parent session.
  await runner.query(
    `UPDATE public.auth_sessions s SET revoked_at = now()
     FROM public.users u WHERE u.id = s.user_id AND u.company_id = $1 AND u.role = 'worker'
       AND ($2::uuid IS NULL OR u.worker_employee_id = $2) AND s.revoked_at IS NULL`,
    [companyId, employeeId ?? null],
  );
}
