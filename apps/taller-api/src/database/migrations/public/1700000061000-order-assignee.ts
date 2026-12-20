import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';
import { orderAssigneeStatements } from '../../tenant/order-assignee-schema';

export class OrderAssignee1700000061000 implements MigrationInterface {
  name = 'OrderAssignee1700000061000';

  private companies(runner: QueryRunner) {
    return runner.manager.query<Array<{ id: string; schema_name: string }>>(
      'SELECT id, schema_name FROM public.companies ORDER BY id',
    );
  }

  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      for (const sql of orderAssigneeStatements(quoteIdentifier(company.schema_name)))
        await runner.query(sql);
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id,version,migration_name) VALUES ($1,36,$2)',
        [company.id, this.name],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      const schema = quoteIdentifier(company.schema_name);
      for (const table of ['orders', 'history_orders']) {
        await runner.query(`LOCK TABLE ${schema}.${table} IN ACCESS EXCLUSIVE MODE`);
        const assigned = await runner.manager.query<unknown[]>(
          `SELECT 1 FROM ${schema}.${table} WHERE assignee_id IS NOT NULL LIMIT 1`,
        );
        if (assigned.length) throw new Error('Existen órdenes con un responsable asignado');
        await runner.query(`ALTER TABLE ${schema}.${table} DROP COLUMN assignee_id`);
      }
      await runner.query(
        `UPDATE public.tenant_schema_versions SET version=35,migration_name='tenant-base-v35' WHERE company_id=$1 AND version=36 AND migration_name='tenant-base-v36'`,
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id=$1 AND version=36',
        [company.id],
      );
    }
  }
}
