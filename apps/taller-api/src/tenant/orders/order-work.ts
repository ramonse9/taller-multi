// Callers use alias o. Only the operational text changes, never the billable lines.
export function operationalWorkSql(
  schema: string,
  source: 'work_performed' | 'work_performed_override' = 'work_performed_override',
): string {
  return `COALESCE(o.${source}, (
    SELECT string_agg(i.description, E'\\n' ORDER BY i.position, i.id)
    FROM ${schema}.order_items i WHERE i.order_id = o.id
  ), '')`;
}
