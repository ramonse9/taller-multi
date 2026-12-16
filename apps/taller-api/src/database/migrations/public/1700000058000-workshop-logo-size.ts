import { MigrationInterface, QueryRunner } from 'typeorm';

export class WorkshopLogoSize1700000058000 implements MigrationInterface {
  name = 'WorkshopLogoSize1700000058000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.companies
      ADD COLUMN logo_size varchar(6) NOT NULL DEFAULT 'medium',
      ADD CONSTRAINT companies_logo_size_check CHECK (logo_size IN ('small', 'medium', 'large'))`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.companies DROP COLUMN logo_size`);
  }
}
