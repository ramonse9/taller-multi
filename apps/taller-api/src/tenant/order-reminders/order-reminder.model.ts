export enum OrderReminderMode {
  Monetary = 'monetary',
  Simple = 'simple',
}

export enum OrderReminderStatus {
  Pending = 'pending',
  Attended = 'attended',
  Cancelled = 'cancelled',
}

export interface OrderReminder {
  id: string;
  orderId: string;
  orderMode: OrderReminderMode;
  message: string;
  /** Calendar date in YYYY-MM-DD format. */
  dueOn: string;
  status: OrderReminderStatus;
  createdAt: Date;
  updatedAt: Date;
}
