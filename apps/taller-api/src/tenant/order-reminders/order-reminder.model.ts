export enum OrderReminderStatus {
  Pending = 'pending',
  Attended = 'attended',
  Cancelled = 'cancelled',
}

export interface OrderReminder {
  id: string;
  orderId: string;
  orderMode: 'monetary' | 'simple';
  message: string;
  /** Calendar date in YYYY-MM-DD format. */
  dueOn: string;
  status: OrderReminderStatus;
  createdAt: Date;
  updatedAt: Date;
}
