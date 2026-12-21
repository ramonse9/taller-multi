import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';
import { orderSupplyRequestStatements } from '../../tenant/order-supply-request-schema';

export class OrderSupplyRequests1700000063000 implements MigrationInterface {
  name = 'OrderSupplyRequests1700000063000';

  private companies(runner: QueryRunner) {
    return runner.manager.query<Array<{ id: string; schema_name: string }>>(
      'SELECT id, schema_name FROM public.companies ORDER BY id',
    );
  }

  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      for (const sql of orderSupplyRequestStatements(quoteIdentifier(company.schema_name)))
        await runner.query(sql);
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id,version,migration_name) VALUES ($1,37,$2)',
        [company.id, this.name],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    const companies = await this.companies(runner);
    for (const company of companies) {
      const table = `${quoteIdentifier(company.schema_name)}.order_supply_requests`;
      await runner.query(`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`);
      const rows = await runner.manager.query<unknown[]>(`SELECT 1 FROM ${table} LIMIT 1`);
      if (rows.length) throw new Error('Existen solicitudes de insumos registradas');
    }
    for (const company of companies) {
      await runner.query(`DROP TABLE ${quoteIdentifier(company.schema_name)}.order_supply_requests`);
      await runner.query(
        `UPDATE public.tenant_schema_versions SET version=36,migration_name='tenant-base-v36'
         WHERE company_id=$1 AND version=37 AND migration_name='tenant-base-v37'`,
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id=$1 AND version=37',
        [company.id],
      );
    }
  }
}
