import { DataSource } from 'typeorm';
import { WorkerLocationSettings1700000065000 } from '../../src/database/migrations/public/1700000065000-worker-location-settings';
import {
  WorkerLocationSettings,
  WORKER_LOCATION_RADIUS_METERS,
} from '../../src/subscriptions/subscription.types';

it('la ubicación se configura por compañía y queda desactivada al migrar y al crear suscripciones', async () => {
  const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    await runner.startTransaction();
    await runner.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
      CREATE TABLE public.company_subscriptions (
        company_id integer PRIMARY KEY, plan_code text NOT NULL, status text NOT NULL,
        order_assignment_enabled_override boolean, worker_order_access_enabled_override boolean
      );
      INSERT INTO public.company_subscriptions VALUES
        (1, 'history', 'active', true, true), (2, 'history', 'active', true, true),
        (3, 'essential', 'active', null, null), (4, 'control', 'suspended', false, false),
        (5, 'invoicing', 'active', true, false)`);
    const migration = new WorkerLocationSettings1700000065000();
    const subscriptions = () =>
      runner.manager.query<Record<string, unknown>[]>(
        'SELECT * FROM public.company_subscriptions WHERE company_id <= 5 ORDER BY company_id',
      );
    const original = await subscriptions();
    await migration.up(runner);
    expect(await subscriptions()).toEqual(
      original.map((row) => ({
        ...row,
        worker_location_restriction_enabled: false,
        workshop_latitude: null,
        workshop_longitude: null,
      })),
    );

    await runner.query(`INSERT INTO public.company_subscriptions(company_id, plan_code, status)
      VALUES (6, 'history', 'active')`);
    const settings = async (id: number) =>
      (
        await runner.manager.query<WorkerLocationSettings[]>(
          `SELECT worker_location_restriction_enabled AS enabled,
              workshop_latitude AS latitude, workshop_longitude AS longitude
       FROM public.company_subscriptions WHERE company_id = $1`,
          [id],
        )
      )[0];
    const empty = { enabled: false, latitude: null, longitude: null };
    expect(await settings(6)).toEqual(empty);
    expect(WORKER_LOCATION_RADIUS_METERS).toBe(80);

    const update = (enabled: boolean, latitude: number | null, longitude: number | null) =>
      runner.query(
        `UPDATE public.company_subscriptions SET worker_location_restriction_enabled=$1,
        workshop_latitude=$2, workshop_longitude=$3 WHERE company_id=1`,
        [enabled, latitude, longitude],
      );
    for (const [enabled, lat, lon] of [
      [true, null, null],
      [false, 0, null],
      [false, null, 0],
      [true, 91, 0],
      [true, -91, 0],
      [true, 0, 181],
      [false, 0, -181],
      [true, NaN, 0],
      [true, 0, Infinity],
    ] as const) {
      await runner.query('SAVEPOINT invalid_location');
      await expect(update(enabled, lat, lon)).rejects.toMatchObject({ code: '23514' });
      await runner.query('ROLLBACK TO SAVEPOINT invalid_location');
    }
    await update(true, -90, 180);
    await update(true, 90, -180);
    const point = { latitude: 24.83566059095529, longitude: -107.41171439885402 };
    await update(true, point.latitude, point.longitude);
    expect(await settings(1)).toEqual({ enabled: true, ...point });
    await runner.query(
      'UPDATE public.company_subscriptions SET worker_location_restriction_enabled=false WHERE company_id=1',
    );
    expect(await settings(1)).toEqual({ enabled: false, ...point });
    expect(await settings(2)).toEqual(empty);
    await migration.down(runner);
    expect(await subscriptions()).toEqual(original);
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await source.destroy();
  }
});
