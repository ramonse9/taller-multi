import { MigrationInterface, QueryRunner } from 'typeorm';

export class CompanyLogoCleanup1700000055000 implements MigrationInterface {
  name = 'CompanyLogoCleanup1700000055000';

  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`CREATE TABLE public.company_logo_cleanup (
      public_id text PRIMARY KEY,
      available_at timestamptz NOT NULL DEFAULT now()
    )`);
    await runner.query(
      'CREATE INDEX company_logo_cleanup_due ON public.company_logo_cleanup (available_at)',
    );
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE public.company_logo_cleanup');
  }
}
