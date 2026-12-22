import { QueryRunner } from 'typeorm';
import { workshopClock } from '../workshop-clock';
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
  const { localDate, upcomingFrom } = await workshopClock(runner, companyId, now);
  return { localDate, upcomingFrom };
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
