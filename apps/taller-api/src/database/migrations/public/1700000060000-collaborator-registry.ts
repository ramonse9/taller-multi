import { MigrationInterface, QueryRunner } from 'typeorm';
import { quoteIdentifier } from '../../schema-name';

export class CollaboratorRegistry1700000060000 implements MigrationInterface {
  private companies(runner: QueryRunner) {
    return runner.manager.query<Array<{ id: string; schema_name: string }>>(
      'SELECT id, schema_name FROM public.companies ORDER BY id',
    );
  }

  async up(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      await runner.query(
        `ALTER TABLE ${quoteIdentifier(company.schema_name)}.employees ALTER COLUMN hired_on DROP NOT NULL`,
      );
      await runner.query(
        'INSERT INTO public.tenant_schema_versions(company_id, version, migration_name) VALUES ($1, 35, $2)',
        [company.id, 'CollaboratorRegistry1700000060000'],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    for (const company of await this.companies(runner)) {
      // SET NOT NULL rejects the rollback if a collaborator has no recorded hire date.
      await runner.query(
        `ALTER TABLE ${quoteIdentifier(company.schema_name)}.employees ALTER COLUMN hired_on SET NOT NULL`,
      );
      await runner.query(
        `UPDATE public.tenant_schema_versions SET version = 34, migration_name = 'tenant-base-v34'
         WHERE company_id = $1 AND version = 35 AND migration_name = 'tenant-base-v35'`,
        [company.id],
      );
      await runner.query(
        'DELETE FROM public.tenant_schema_versions WHERE company_id = $1 AND version = 35',
        [company.id],
      );
    }
  }
}
