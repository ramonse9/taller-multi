import { MigrationInterface, QueryRunner } from 'typeorm';

export class CompanyLogo1700000054000 implements MigrationInterface {
  name = 'CompanyLogo1700000054000';

  async up(runner: QueryRunner): Promise<void> {
    await runner.query('ALTER TABLE public.companies ADD COLUMN logo_public_id text UNIQUE');
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('ALTER TABLE public.companies DROP COLUMN logo_public_id');
  }
}
