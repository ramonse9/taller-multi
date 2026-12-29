import { MigrationInterface, QueryRunner } from 'typeorm';

export class WorkerLocationSettings1700000065000 implements MigrationInterface {
  name = 'WorkerLocationSettings1700000065000';

  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE public.company_subscriptions
      ADD COLUMN worker_location_restriction_enabled boolean NOT NULL DEFAULT false,
      ADD COLUMN workshop_latitude double precision,
      ADD COLUMN workshop_longitude double precision,
      ADD CONSTRAINT company_subscriptions_worker_location_check CHECK (
        (NOT worker_location_restriction_enabled
          AND workshop_latitude IS NULL AND workshop_longitude IS NULL)
        OR (workshop_latitude IS NOT NULL AND workshop_longitude IS NOT NULL
          AND workshop_latitude BETWEEN -90 AND 90
          AND workshop_longitude BETWEEN -180 AND 180)
      )`);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE public.company_subscriptions
      DROP CONSTRAINT company_subscriptions_worker_location_check,
      DROP COLUMN worker_location_restriction_enabled,
      DROP COLUMN workshop_latitude,
      DROP COLUMN workshop_longitude`);
  }
}
