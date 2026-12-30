import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';
import { orderWorkOverrideStatement } from '../../tenant/order-work-override-schema';

export class OrderWorkOverride1700000066000 implements MigrationInterface {
  name = 'OrderWorkOverride1700000066000';

  private companies(runner: QueryRunner) {
    return runner.manager.query<Array<{ id: string; schema_name: string }>>(
      'SELECT id, schema_name FROM public.companies ORDER BY id',
    );
  }

  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      await runner.query(orderWorkOverrideStatement(quoteIdentifier(company.schema_name)));
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id,version,migration_name) VALUES ($1,39,$2)',
        [company.id, this.name],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    const companies = await this.companies(runner);
    for (const company of companies) {
      const table = `${quoteIdentifier(company.schema_name)}.orders`;
      await runner.query(`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`);
      const corrections = await runner.manager.query<unknown[]>(
        `SELECT 1 FROM ${table} WHERE work_performed_override IS NOT NULL LIMIT 1`,
      );
      if (corrections.length) throw new Error('Existen correcciones del trabajo realizado');
    }
    for (const company of companies) {
      const schema = quoteIdentifier(company.schema_name);
      await runner.query(`ALTER TABLE ${schema}.orders DROP COLUMN work_performed_override`);
      await runner.query(
        `UPDATE public.tenant_schema_versions SET version=38,migration_name='tenant-base-v38'
         WHERE company_id=$1 AND version=39 AND migration_name='tenant-base-v39'`,
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id=$1 AND version=39 AND migration_name=$2',
        [company.id, this.name],
      );
    }
  }
}
