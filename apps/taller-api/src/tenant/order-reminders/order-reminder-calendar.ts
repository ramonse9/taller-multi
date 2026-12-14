import { QueryRunner } from 'typeorm';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { OrderReminder, OrderReminderStatus } from './order-reminder.model';

/** Uses the timezone assigned to the principal administrator during company onboarding. */
export async function workshopReminderDate(
  runner: QueryRunner,
  companyId: string,
  now = new Date(),
): Promise<string> {
  const [row] = await runner.manager.query<Array<{ today: string }>>(
    `SELECT to_char($3::timestamptz AT TIME ZONE COALESCE((
       SELECT timezone_code FROM public.users
       WHERE company_id = $1 AND role = $2
       ORDER BY created_at ASC, id ASC
       LIMIT 1
     ), 'America/Mazatlan'), 'YYYY-MM-DD') AS today`,
    [companyId, PlatformRole.CompanyAdmin, now],
  );
  return row!.today;
}

export type OrderReminderTiming = 'today' | 'overdue' | 'upcoming';

export function orderReminderTiming(
  reminder: Pick<OrderReminder, 'dueOn' | 'status'>,
  today: string,
): OrderReminderTiming | null {
  if (reminder.status !== OrderReminderStatus.Pending) return null;
  return pendingReminderTiming(reminder.dueOn, today);
}

export function pendingReminderTiming(dueOn: string, today: string): OrderReminderTiming {
  if (dueOn === today) return 'today';
  return dueOn < today ? 'overdue' : 'upcoming';
}
