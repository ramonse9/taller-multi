import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';
import { orderObservationStatements } from '../../tenant/order-observation-schema';

export class OrderObservations1700000064000 implements MigrationInterface {
  name = 'OrderObservations1700000064000';

  private companies(runner: QueryRunner) {
    return runner.manager.query<Array<{ id: string; schema_name: string }>>(
      'SELECT id, schema_name FROM public.companies ORDER BY id',
    );
  }

  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      for (const sql of orderObservationStatements(quoteIdentifier(company.schema_name)))
        await runner.query(sql);
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id,version,migration_name) VALUES ($1,38,$2)',
        [company.id, this.name],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    const companies = await this.companies(runner);
    for (const company of companies) {
      const table = `${quoteIdentifier(company.schema_name)}.order_observations`;
      await runner.query(`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`);
      const rows = await runner.manager.query<unknown[]>(
        `SELECT 1 FROM ${table} WHERE description IS NULL LIMIT 1`,
      );
      if (rows.length)
        throw new Error('Existen observaciones que no se pueden convertir a insumos');
    }
    for (const company of companies) {
      const schema = quoteIdentifier(company.schema_name);
      const table = `${schema}.order_observations`;
      await runner.query(`DROP VIEW ${schema}.order_supply_requests`);
      await runner.query(`DROP TRIGGER observation_from_supply ON ${table}`);
      await runner.query(`DROP FUNCTION ${schema}.observation_from_supply()`);
      await runner.query(`ALTER TABLE ${table}
        DROP COLUMN observation,
        ALTER COLUMN description SET NOT NULL,
        ALTER COLUMN quantity SET NOT NULL,
        ALTER COLUMN unit SET NOT NULL`);
      await runner.query(`ALTER TABLE ${table} RENAME TO order_supply_requests`);
      await runner.query(
        `UPDATE public.tenant_schema_versions SET version=37,migration_name='tenant-base-v37'
         WHERE company_id=$1 AND version=38 AND migration_name='tenant-base-v38'`,
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id=$1 AND version=38',
        [company.id],
      );
    }
  }
}
