import { DataSource } from 'typeorm';
import { HistoryTrackingSettings1700000052000 } from '../../src/database/migrations/public/1700000052000-history-tracking-settings';

describe('History tracking migration', () => {
  it('preserves existing companies and order data, defaults new subscriptions to false and supports a fresh schema', async () => {
    const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
    await source.initialize();
    const runner = source.createQueryRunner();
    try {
      await runner.connect();
      await runner.startTransaction();
      await runner.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
        CREATE TABLE public.company_subscriptions(company_id integer PRIMARY KEY, plan_code text, status text);
        CREATE TABLE public.tracking_order_fixture(id integer, status text, payment_status text);
        INSERT INTO public.tracking_order_fixture VALUES(1,'completed','paid');
        INSERT INTO public.company_subscriptions VALUES(1,'history','active'),(2,'essential','active'),(3,'control','active'),(4,'invoicing','active');`);
      const migration = new HistoryTrackingSettings1700000052000();
      await migration.up(runner);
      const rows = await runner.query(
        'SELECT history_track_operational_status, history_track_payment FROM public.company_subscriptions',
      );
      expect(rows).toHaveLength(4);
      for (const row of rows)
        expect(row).toEqual({
          history_track_operational_status: true,
          history_track_payment: true,
        });
      expect(await runner.query('SELECT * FROM public.tracking_order_fixture')).toEqual([
        { id: 1, status: 'completed', payment_status: 'paid' },
      ]);
      await runner.query(
        "INSERT INTO public.company_subscriptions(company_id,plan_code,status) VALUES(5,'history','active')",
      );
      expect(
        (
          await runner.query(
            'SELECT history_track_operational_status, history_track_payment FROM public.company_subscriptions WHERE company_id=5',
          )
        )[0],
      ).toEqual({ history_track_operational_status: false, history_track_payment: false });
      await migration.down(runner);
      await runner.query('DELETE FROM public.company_subscriptions');
      await migration.up(runner);
      await runner.query(
        "INSERT INTO public.company_subscriptions(company_id,plan_code,status) VALUES(6,'history','active')",
      );
      expect(
        (
          await runner.query(
            'SELECT history_track_operational_status, history_track_payment FROM public.company_subscriptions',
          )
        )[0],
      ).toEqual({ history_track_operational_status: false, history_track_payment: false });
    } finally {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      await runner.release();
      await source.destroy();
    }
  });
});
