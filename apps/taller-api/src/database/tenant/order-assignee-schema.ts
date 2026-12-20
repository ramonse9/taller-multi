export function orderAssigneeStatements(schema: string): string[] {
  return ['orders', 'history_orders'].map(
    (table) =>
      `ALTER TABLE ${schema}.${table} ADD COLUMN assignee_id uuid REFERENCES ${schema}.employees(id) ON DELETE RESTRICT`,
  );
}
