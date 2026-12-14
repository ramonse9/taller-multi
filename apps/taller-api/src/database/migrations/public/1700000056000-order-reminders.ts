import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';
import { orderReminderStatements } from '../../tenant/order-reminder-schema';

export class OrderReminders1700000056000 implements MigrationInterface {
  name = 'OrderReminders1700000056000';

  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      for (const statement of orderReminderStatements(quoteIdentifier(company.schema_name))) {
        await runner.query(statement);
      }
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id, version, migration_name) VALUES ($1, 34, $2)',
        [company.id, this.name],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    const companies = await this.companies(runner);
    for (const company of companies) {
      const table = `${quoteIdentifier(company.schema_name)}.order_reminders`;
      await runner.query(`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`);
      const rows = await runner.manager.query<unknown[]>(`SELECT 1 FROM ${table} LIMIT 1`);
      if (rows.length) {
        throw new Error(`El schema ${company.schema_name} contiene recordatorios de órdenes`);
      }
    }
    for (const company of companies) {
      await runner.query(`DROP TABLE ${quoteIdentifier(company.schema_name)}.order_reminders`);
      await runner.query(
        `UPDATE public.tenant_schema_versions SET version = 33, migration_name = 'tenant-base-v33'
         WHERE company_id = $1 AND version = 34 AND migration_name = 'tenant-base-v34'`,
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id = $1 AND version = 34',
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
