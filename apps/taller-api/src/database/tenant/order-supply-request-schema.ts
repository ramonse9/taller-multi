export function orderSupplyRequestStatements(schema: string): string[] {
  return [
    `CREATE TABLE ${schema}.order_supply_requests (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      service_order_id uuid REFERENCES ${schema}.orders(id) ON DELETE RESTRICT,
      history_order_id uuid REFERENCES ${schema}.history_orders(id) ON DELETE RESTRICT,
      description varchar(300) NOT NULL CHECK (description ~ '[^[:space:]]'),
      quantity numeric(12,3) NOT NULL CHECK (quantity BETWEEN 0.001 AND 999999999.999),
      unit varchar(80) NOT NULL CHECK (unit ~ '[^[:space:]]'),
      created_by_user_id uuid NOT NULL REFERENCES public.users(id),
      created_by_employee_id uuid NOT NULL REFERENCES ${schema}.employees(id),
      created_by_name varchar(180) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
      CHECK (num_nonnulls(service_order_id, history_order_id) = 1)
    )`,
    `CREATE INDEX order_supply_requests_service_idx ON ${schema}.order_supply_requests(service_order_id, id)
     WHERE service_order_id IS NOT NULL`,
    `CREATE INDEX order_supply_requests_history_idx ON ${schema}.order_supply_requests(history_order_id, id)
     WHERE history_order_id IS NOT NULL`,
  ];
}
