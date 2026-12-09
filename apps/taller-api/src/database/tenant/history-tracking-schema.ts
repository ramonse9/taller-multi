export function historyTrackingStatements(schema: string): string[] {
  return [
    `ALTER TABLE ${schema}.history_orders
      ALTER COLUMN status DROP NOT NULL, ALTER COLUMN status DROP DEFAULT,
      ALTER COLUMN payment_status DROP NOT NULL, ALTER COLUMN payment_status DROP DEFAULT`,
    `ALTER TABLE ${schema}.history_order_events
      ALTER COLUMN status DROP NOT NULL, ALTER COLUMN payment_status DROP NOT NULL`,
  ];
}
