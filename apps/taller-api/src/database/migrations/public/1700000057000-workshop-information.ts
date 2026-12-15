import { MigrationInterface, QueryRunner } from 'typeorm';

export class WorkshopInformation1700000057000 implements MigrationInterface {
  name = 'WorkshopInformation1700000057000';

  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE public.companies
      ADD COLUMN display_name varchar(150),
      ADD COLUMN contact_address varchar(300),
      ADD COLUMN contact_phone varchar(40),
      ADD COLUMN contact_email varchar(254)`);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE public.companies
      DROP COLUMN display_name,
      DROP COLUMN contact_address,
      DROP COLUMN contact_phone,
      DROP COLUMN contact_email`);
  }
}
