const MONTHS_BY_PRESET = {
  oneMonth: 1,
  twoMonths: 2,
  threeMonths: 3,
  sixMonths: 6,
} as const;

export type ReminderPreset = "twoWeeks" | keyof typeof MONTHS_BY_PRESET;

const CALENDAR_DATE = /^(?!0000)\d{4}-\d{2}-\d{2}$/;

export function validReminderDate(value: string): boolean {
  if (!CALENDAR_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function reminderPresetDate(
  localDate: string,
  preset: ReminderPreset,
): string | null {
  if (!validReminderDate(localDate)) return null;
  // The server already resolved the workshop's civil date. UTC is used only for calendar arithmetic.
  const date = new Date(`${localDate}T00:00:00Z`);
  if (preset === "twoWeeks") {
    date.setUTCDate(date.getUTCDate() + 14);
  } else {
    const day = date.getUTCDate();
    const months = MONTHS_BY_PRESET[preset];
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + months);
    const lastOfMonth = new Date(date);
    lastOfMonth.setUTCMonth(date.getUTCMonth() + 1, 0);
    date.setUTCDate(Math.min(day, lastOfMonth.getUTCDate()));
  }
  return date.getUTCFullYear() > 9999 ? null : date.toISOString().slice(0, 10);
}
