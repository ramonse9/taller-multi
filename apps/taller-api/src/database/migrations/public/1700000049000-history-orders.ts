import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';
import { historyOrderStatements } from '../../tenant/history-order-schema';

export class HistoryOrders1700000049000 implements MigrationInterface {
  name = 'HistoryOrders1700000049000';

  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      for (const statement of historyOrderStatements(quoteIdentifier(company.schema_name))) {
        await runner.query(statement);
      }
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id, version, migration_name) VALUES ($1, 30, $2)',
        [company.id, this.name],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      const schema = quoteIdentifier(company.schema_name);
      await runner.query(`LOCK TABLE ${schema}.history_orders IN ACCESS EXCLUSIVE MODE`);
      const existing = await runner.manager.query<unknown[]>(
        `SELECT 1 FROM ${schema}.history_orders LIMIT 1`,
      );
      if (existing.length)
        throw new Error(`El schema ${company.schema_name} contiene órdenes de historial`);
      await runner.query(`DROP TABLE ${schema}.history_order_events, ${schema}.history_orders`);
      await runner.query(
        `UPDATE public.tenant_schema_versions SET version = 29, migration_name = 'tenant-base-v29'
         WHERE company_id = $1 AND version = 30 AND migration_name = 'tenant-base-v30'`,
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id = $1 AND version = 30',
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
