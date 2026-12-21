import { MigrationInterface, QueryRunner } from 'typeorm';

export class WorkerAccounts1700000062000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE public.users
      DROP CONSTRAINT users_role_check,
      ADD COLUMN worker_employee_id uuid,
      ADD CONSTRAINT users_role_check CHECK (role IN ('platform_admin','company_admin','admin','user','worker')),
      ADD CONSTRAINT worker_identity_check CHECK ((role = 'worker') = (worker_employee_id IS NOT NULL)),
      ADD CONSTRAINT worker_identity_unique UNIQUE (company_id, worker_employee_id)`);
  }

  async down(runner: QueryRunner): Promise<void> {
    // The original role constraint blocks rollback while any worker accounts exist.
    await runner.query(`ALTER TABLE public.users
      DROP CONSTRAINT users_role_check,
      ADD CONSTRAINT users_role_check CHECK (role IN ('platform_admin','company_admin','admin','user')),
      DROP COLUMN worker_employee_id`);
  }
}
