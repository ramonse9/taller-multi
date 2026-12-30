// Existing service orders continue to derive their history text from order_items.
export function orderWorkOverrideStatement(schema: string): string {
  return `ALTER TABLE ${schema}.orders
    ADD COLUMN work_performed_override varchar(4000)
    CHECK (work_performed_override ~ '[^[:space:]]')`;
}
