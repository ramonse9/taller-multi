// Shared by existing tenants upgrading to v31 and newly provisioned tenants.
export function orderMileageStatements(schema: string): string[] {
  const mileage = 'ADD COLUMN mileage_km integer CHECK (mileage_km >= 0)';
  return [
    `ALTER TABLE ${schema}.orders ${mileage}`,
    `ALTER TABLE ${schema}.history_orders ${mileage}, ADD COLUMN external_folio varchar(50)`,
  ];
}
