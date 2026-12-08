import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';

export class VehicleSerialLength1700000051000 implements MigrationInterface {
  name = 'VehicleSerialLength1700000051000';

  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      const table = `${quoteIdentifier(company.schema_name)}.vehicles`;
      await runner.query(`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`);
      await this.dropSerialCheck(runner, table);
      await runner.query(`ALTER TABLE ${table} ALTER COLUMN serial_number TYPE varchar(17),
        ADD CONSTRAINT vehicles_serial_number_format CHECK
        (serial_number IS NULL OR serial_number ~ '^([A-HJ-NPR-Z0-9]{10}|[A-HJ-NPR-Z0-9]{17})$')`);
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id, version, migration_name) VALUES ($1, 32, $2)',
        [company.id, this.name],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    const companies = await this.companies(runner);
    for (const company of companies) {
      const table = `${quoteIdentifier(company.schema_name)}.vehicles`;
      await runner.query(`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`);
      const [row] = await runner.manager.query<Array<{ has_full: boolean }>>(
        `SELECT EXISTS(SELECT 1 FROM ${table} WHERE length(serial_number) = 17) AS has_full`,
      );
      if (row?.has_full)
        throw new Error(
          `No se puede revertir: ${company.schema_name} contiene series de 17 caracteres`,
        );
    }
    for (const company of companies) {
      const table = `${quoteIdentifier(company.schema_name)}.vehicles`;
      await this.dropSerialCheck(runner, table);
      await runner.query(`ALTER TABLE ${table} ALTER COLUMN serial_number TYPE varchar(10),
        ADD CONSTRAINT vehicles_serial_number_format CHECK
        (serial_number IS NULL OR serial_number ~ '^[A-HJ-NPR-Z0-9]{10}$')`);
      await runner.query(
        `UPDATE public.tenant_schema_versions SET version = 31, migration_name = 'tenant-base-v31'
         WHERE company_id = $1 AND version = 32 AND migration_name = 'tenant-base-v32'`,
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id = $1 AND version = 32',
        [company.id],
      );
    }
  }

  private companies(runner: QueryRunner) {
    return runner.manager.query<Array<{ id: string; schema_name: string }>>(
      'SELECT id, schema_name FROM public.companies ORDER BY id',
    );
  }

  private async dropSerialCheck(runner: QueryRunner, table: string) {
    // Older tenants use an explicit name; base schemas used a PostgreSQL-generated name.
    const checks = await runner.manager.query<Array<{ conname: string }>>(
      `SELECT c.conname FROM pg_constraint c JOIN pg_attribute a
       ON a.attrelid = c.conrelid AND a.attname = 'serial_number'
       WHERE c.conrelid = $1::regclass AND c.contype = 'c' AND c.conkey = ARRAY[a.attnum]`,
      [table],
    );
    for (const check of checks)
      await runner.query(`ALTER TABLE ${table} DROP CONSTRAINT ${quoteIdentifier(check.conname)}`);
  }
}
