import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';
import { historyTrackingStatements } from '../../tenant/history-tracking-schema';

export class HistoryOrderTracking1700000053000 implements MigrationInterface {
  name = 'HistoryOrderTracking1700000053000';
  private companies(runner: QueryRunner) {
    return runner.manager.query<Array<{ id: string; schema_name: string }>>(
      'SELECT id, schema_name FROM public.companies ORDER BY id',
    );
  }
  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      for (const sql of historyTrackingStatements(quoteIdentifier(company.schema_name)))
        await runner.query(sql);
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id,version,migration_name) VALUES($1,33,$2)',
        [company.id, this.name],
      );
    }
  }
  async down(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      const schema = quoteIdentifier(company.schema_name);
      await runner.query(
        `LOCK TABLE ${schema}.history_orders, ${schema}.history_order_events IN ACCESS EXCLUSIVE MODE`,
      );
      for (const table of ['history_orders', 'history_order_events']) {
        const rows = await runner.query(
          `SELECT 1 FROM ${schema}.${table} WHERE status IS NULL OR payment_status IS NULL LIMIT 1`,
        );
        if (rows.length)
          throw new Error('No se puede revertir: existen órdenes o eventos sin seguimiento');
        await runner.query(
          `ALTER TABLE ${schema}.${table} ALTER COLUMN status SET NOT NULL, ALTER COLUMN payment_status SET NOT NULL`,
        );
      }
      await runner.query(
        `ALTER TABLE ${schema}.history_orders ALTER COLUMN status SET DEFAULT 'in_progress', ALTER COLUMN payment_status SET DEFAULT 'pending'`,
      );
      await runner.query(
        "UPDATE public.tenant_schema_versions SET version=32,migration_name='tenant-base-v32' WHERE company_id=$1 AND version=33 AND migration_name='tenant-base-v33'",
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id=$1 AND version=33',
        [company.id],
      );
    }
  }
}
