import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';
import { orderMileageStatements } from '../../tenant/order-mileage-schema';

export class OrderMileage1700000050000 implements MigrationInterface {
  name = 'OrderMileage1700000050000';

  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      for (const statement of orderMileageStatements(quoteIdentifier(company.schema_name))) {
        await runner.query(statement);
      }
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id, version, migration_name) VALUES ($1, 31, $2)',
        [company.id, this.name],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      const schema = quoteIdentifier(company.schema_name);
      await runner.query(
        `LOCK TABLE ${schema}.orders, ${schema}.history_orders IN ACCESS EXCLUSIVE MODE`,
      );
      const [row] = await runner.manager.query<Array<{ has_data: boolean }>>(
        `SELECT EXISTS (SELECT 1 FROM ${schema}.orders WHERE mileage_km IS NOT NULL)
             OR EXISTS (SELECT 1 FROM ${schema}.history_orders
                        WHERE mileage_km IS NOT NULL OR external_folio IS NOT NULL) AS has_data`,
      );
      if (row?.has_data) {
        throw new Error(
          `El schema ${company.schema_name} contiene kilometrajes o folios externos de historial`,
        );
      }
      await runner.query(`ALTER TABLE ${schema}.orders DROP COLUMN mileage_km`);
      await runner.query(
        `ALTER TABLE ${schema}.history_orders DROP COLUMN mileage_km, DROP COLUMN external_folio`,
      );
      await runner.query(
        `UPDATE public.tenant_schema_versions SET version = 30, migration_name = 'tenant-base-v30'
         WHERE company_id = $1 AND version = 31 AND migration_name = 'tenant-base-v31'`,
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id = $1 AND version = 31',
        [company.id],
      );
    }
  }

  private companies(runner: QueryRunner) {
    return runner.manager.query<Array<{ id: string; schema_name: string }>>(
      'SELECT id, schema_name FROM public.companies ORDER BY id',
    );
  }
}
