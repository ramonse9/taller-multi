// Both provisioning and the upgrade use the same tenant-qualified DDL.
export function orderReminderStatements(schema: string): string[] {
  return [
    `CREATE TABLE ${schema}.order_reminders (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      service_order_id uuid REFERENCES ${schema}.orders(id) ON DELETE RESTRICT,
      history_order_id uuid REFERENCES ${schema}.history_orders(id) ON DELETE RESTRICT,
      message varchar(200) NOT NULL CHECK (message ~ '[^[:space:]]'),
      due_on date NOT NULL CHECK (isfinite(due_on)),
      status varchar(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','attended','cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CHECK (num_nonnulls(service_order_id, history_order_id) = 1)
    )`,
    `CREATE INDEX order_reminders_service_order_idx ON ${schema}.order_reminders(service_order_id)
     WHERE service_order_id IS NOT NULL`,
    `CREATE INDEX order_reminders_history_order_idx ON ${schema}.order_reminders(history_order_id)
     WHERE history_order_id IS NOT NULL`,
    `CREATE INDEX order_reminders_pending_due_idx ON ${schema}.order_reminders(due_on, id)
     WHERE status = 'pending'`,
  ];
}
