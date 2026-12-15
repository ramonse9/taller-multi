import { QueryRunner } from 'typeorm';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { OrderReminder, OrderReminderStatus } from './order-reminder.model';

export interface OrderReminderCalendar {
  localDate: string;
  upcomingFrom: string;
}

/** Uses the timezone assigned to the principal administrator during company onboarding. */
export async function workshopReminderCalendar(
  runner: QueryRunner,
  companyId: string,
  now = new Date(),
): Promise<OrderReminderCalendar> {
  const [calendar] = await runner.manager.query<OrderReminderCalendar[]>(
    `SELECT to_char(local_date, 'YYYY-MM-DD') AS "localDate",
            to_char(local_date + 7, 'YYYY-MM-DD') AS "upcomingFrom"
     FROM (
       SELECT ($3::timestamptz AT TIME ZONE COALESCE((
         SELECT timezone_code FROM public.users
         WHERE company_id = $1 AND role = $2
         ORDER BY created_at ASC, id ASC
         LIMIT 1
       ), 'America/Mazatlan'))::date AS local_date
     ) clock`,
    [companyId, PlatformRole.CompanyAdmin, now],
  );
  return calendar!;
}

export const ORDER_REMINDER_TIMINGS = ['today', 'overdue', 'pending', 'upcoming'] as const;
export type OrderReminderTiming = (typeof ORDER_REMINDER_TIMINGS)[number];

export function orderReminderTiming(
  reminder: Pick<OrderReminder, 'dueOn' | 'status'>,
  calendar: OrderReminderCalendar,
): OrderReminderTiming | null {
  if (reminder.status !== OrderReminderStatus.Pending) return null;
  return pendingReminderTiming(reminder.dueOn, calendar);
}

export function pendingReminderTiming(
  dueOn: string,
  { localDate, upcomingFrom }: OrderReminderCalendar,
): OrderReminderTiming {
  if (dueOn === localDate) return 'today';
  if (dueOn < localDate) return 'overdue';
  return dueOn < upcomingFrom ? 'pending' : 'upcoming';
}
