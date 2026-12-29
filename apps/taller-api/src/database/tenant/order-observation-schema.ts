// Preserve the v37 columns for a lossless rollback and for clients still writing supplies.
// Even at their maximum lengths the three fields fit in 500 characters.
const supplyText = (prefix: string) =>
  `${prefix}description || ' — ' || trim_scale(${prefix}quantity)::text || ' ' || ${prefix}unit`;

export function orderObservationStatements(schema: string): string[] {
  const table = `${schema}.order_observations`;
  return [
    `ALTER TABLE ${schema}.order_supply_requests RENAME TO order_observations`,
    `ALTER TABLE ${table}
       ADD COLUMN observation text,
       ALTER COLUMN description DROP NOT NULL,
       ALTER COLUMN quantity DROP NOT NULL,
       ALTER COLUMN unit DROP NOT NULL`,
    `UPDATE ${table} SET observation = ${supplyText('')}`,
    `ALTER TABLE ${table}
       ALTER COLUMN observation SET NOT NULL,
       ADD CONSTRAINT order_observation_text CHECK (
         char_length(observation) <= 500 AND observation ~ '[^[:space:]]'
       ),
       ADD CONSTRAINT order_observation_legacy CHECK (
         num_nonnulls(description, quantity, unit) = 0 OR
         (num_nonnulls(description, quantity, unit) = 3 AND observation = ${supplyText('')})
       )`,
    // Keep the old API's INSERT ... RETURNING and reads working during the transition.
    `CREATE VIEW ${schema}.order_supply_requests AS
       SELECT id, service_order_id, history_order_id, description, quantity, unit,
              created_by_user_id, created_by_employee_id, created_by_name, created_at
       FROM ${table} WHERE description IS NOT NULL WITH LOCAL CHECK OPTION`,
    `CREATE FUNCTION ${schema}.observation_from_supply() RETURNS trigger
       LANGUAGE plpgsql AS $$
       BEGIN
         NEW.observation := ${supplyText('NEW.')};
         RETURN NEW;
       END;
       $$`,
    `CREATE TRIGGER observation_from_supply BEFORE INSERT ON ${table}
       FOR EACH ROW WHEN (NEW.observation IS NULL AND NEW.description IS NOT NULL)
       EXECUTE FUNCTION ${schema}.observation_from_supply()`,
  ];
}
