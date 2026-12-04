// Both provisioning and the upgrade use the same tenant-qualified DDL.
export function historyOrderStatements(schema: string): string[] {
  return [
    `CREATE TABLE ${schema}.history_orders (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      folio bigint NOT NULL UNIQUE DEFAULT nextval(pg_get_serial_sequence('${schema}.orders', 'folio')::regclass),
      customer_id uuid NOT NULL REFERENCES ${schema}.customers(id),
      vehicle_id uuid NOT NULL REFERENCES ${schema}.vehicles(id),
      work_performed varchar(4000) NOT NULL CHECK (work_performed ~ '[^[:space:]]'),
      payment_status varchar(8) NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','deposit','paid')),
      status varchar(24) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','cancelled')),
      opened_at timestamptz NOT NULL DEFAULT now(),
      closed_at timestamptz,
      created_by_user_id uuid NOT NULL REFERENCES public.users(id),
      updated_by_user_id uuid NOT NULL REFERENCES public.users(id),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX history_orders_vehicle_date_idx ON ${schema}.history_orders(vehicle_id, opened_at DESC, folio DESC)`,
    `CREATE TABLE ${schema}.history_order_events (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      order_id uuid NOT NULL REFERENCES ${schema}.history_orders(id),
      status varchar(24) NOT NULL,
      payment_status varchar(8) NOT NULL,
      event_type varchar(16) NOT NULL CHECK (event_type IN ('created','edited','status','payment')),
      changed_by_user_id uuid NOT NULL REFERENCES public.users(id),
      changed_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX history_order_events_order_idx ON ${schema}.history_order_events(order_id, id)`,
  ];
}
