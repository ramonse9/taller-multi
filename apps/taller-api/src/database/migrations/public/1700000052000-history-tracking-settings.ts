import { MigrationInterface, QueryRunner } from 'typeorm';

export class HistoryTrackingSettings1700000052000 implements MigrationInterface {
  name = 'HistoryTrackingSettings1700000052000';

  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE public.company_subscriptions
      ADD COLUMN history_track_operational_status boolean NOT NULL DEFAULT true,
      ADD COLUMN history_track_payment boolean NOT NULL DEFAULT true`);
    // Preserve existing companies; new subscriptions default to no tracking.
    await runner.query(`ALTER TABLE public.company_subscriptions
      ALTER COLUMN history_track_operational_status SET DEFAULT false,
      ALTER COLUMN history_track_payment SET DEFAULT false`);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE public.company_subscriptions
      DROP COLUMN history_track_payment,
      DROP COLUMN history_track_operational_status`);
  }
}
