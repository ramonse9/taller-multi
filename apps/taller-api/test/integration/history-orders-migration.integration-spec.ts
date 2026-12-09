import { HistoryOrderTracking1700000053000 } from '../../src/database/migrations/public/1700000053000-history-order-tracking';
import { DataSource } from 'typeorm';
import { HistoryOrders1700000049000 } from '../../src/database/migrations/public/1700000049000-history-orders';
import { OrderMileage1700000050000 } from '../../src/database/migrations/public/1700000050000-order-mileage';

describe('Migración de órdenes de historial en PostgreSQL', () => {
  it('preserva órdenes, conceptos, folios y pagos previos y protege órdenes simples al revertir', async () => {
    const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
    await source.initialize();
    const runner = source.createQueryRunner();
    try {
      await runner.connect();
      await runner.startTransaction();
      // The test database is restored by transaction rollback, including its original public schema.
      await runner.query('DROP SCHEMA public CASCADE');
      await runner.query('CREATE SCHEMA public');
      await runner.query(`CREATE TABLE public.companies(id uuid PRIMARY KEY, schema_name text);
        CREATE TABLE public.users(id uuid PRIMARY KEY);
        CREATE TABLE public.tenant_schema_versions(company_id uuid, version integer, migration_name text, PRIMARY KEY(company_id, version));
        CREATE SCHEMA history_upgrade;
        CREATE TABLE history_upgrade.customers(id uuid PRIMARY KEY DEFAULT gen_random_uuid());
        CREATE TABLE history_upgrade.vehicles(id uuid PRIMARY KEY DEFAULT gen_random_uuid());
        CREATE TABLE history_upgrade.orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), folio bigint GENERATED ALWAYS AS IDENTITY UNIQUE, external_folio varchar(50), status text, total numeric(14,2), is_paid boolean);
        CREATE TABLE history_upgrade.order_items(order_id uuid REFERENCES history_upgrade.orders(id), quantity numeric, description text);
        INSERT INTO public.companies VALUES(gen_random_uuid(),'history_upgrade');
        INSERT INTO public.tenant_schema_versions SELECT id,29,'tenant-base-v29' FROM public.companies;
        INSERT INTO public.users VALUES(gen_random_uuid());
        INSERT INTO history_upgrade.customers DEFAULT VALUES;
        INSERT INTO history_upgrade.vehicles DEFAULT VALUES;
        INSERT INTO history_upgrade.orders(status,total,is_paid,external_folio) VALUES ('completed',120,true,'T-001');
        INSERT INTO history_upgrade.order_items SELECT id,1,'Servicio anterior' FROM history_upgrade.orders;`);
      const original = () =>
        runner.manager.query<Record<string, unknown>[]>(
          'SELECT o.*, i.description, i.quantity FROM history_upgrade.orders o JOIN history_upgrade.order_items i ON i.order_id=o.id',
        );
      const before = await original();
      const migration = new HistoryOrders1700000049000();
      await migration.up(runner);
      expect(await original()).toEqual(before);
      expect(
        await runner.query('SELECT version FROM public.tenant_schema_versions ORDER BY version'),
      ).toEqual([{ version: 29 }, { version: 30 }]);
      await migration.down(runner);
      await migration.up(runner);
      const inserted =
        (await runner.query(`INSERT INTO history_upgrade.history_orders(customer_id,vehicle_id,work_performed,created_by_user_id,updated_by_user_id)
        SELECT c.id,v.id,'Segunda visita',u.id,u.id FROM history_upgrade.customers c,history_upgrade.vehicles v,public.users u
        RETURNING folio::text,payment_status`)) as unknown[];
      expect(inserted).toEqual([{ folio: '2', payment_status: 'pending' }]);
      await expect(migration.down(runner)).rejects.toThrow('contiene órdenes de historial');
      expect(await original()).toEqual(before);

      const mileage = new OrderMileage1700000050000();
      await mileage.up(runner);
      expect(await original()).toEqual(before.map((row) => ({ ...row, mileage_km: null })));
      expect(
        await runner.query('SELECT mileage_km, external_folio FROM history_upgrade.history_orders'),
      ).toEqual([{ mileage_km: null, external_folio: null }]);
      await mileage.down(runner);
      expect(await original()).toEqual(before);
      await mileage.up(runner);
      for (const table of ['orders', 'history_orders']) {
        const update = (value: string) =>
          runner.query(`UPDATE history_upgrade.${table} SET mileage_km = $1 RETURNING mileage_km`, [
            value,
          ]);
        for (const reading of [0, 82400, 2147483647]) {
          expect(await update(String(reading))).toEqual([[{ mileage_km: reading }], 1]);
        }
        for (const invalid of ['-1', '1.5', '2147483648']) {
          await runner.query('SAVEPOINT invalid_reading');
          await expect(update(invalid)).rejects.toThrow();
          await runner.query('ROLLBACK TO SAVEPOINT invalid_reading');
        }
      }
      await expect(mileage.down(runner)).rejects.toThrow('contiene kilometrajes');
      const oldTracking = await runner.query(
        'SELECT status,payment_status FROM history_upgrade.history_orders',
      );
      const tracking = new HistoryOrderTracking1700000053000();
      await tracking.up(runner);
      expect(
        await runner.query('SELECT status,payment_status FROM history_upgrade.history_orders'),
      ).toEqual(oldTracking);
      await tracking.down(runner);
      await tracking.up(runner);
      const noTracking =
        await runner.query(`INSERT INTO history_upgrade.history_orders(customer_id,vehicle_id,work_performed,created_by_user_id,updated_by_user_id)
        SELECT c.id,v.id,'Sin seguimiento',u.id,u.id FROM history_upgrade.customers c,history_upgrade.vehicles v,public.users u RETURNING status,payment_status`);
      expect(noTracking).toEqual([{ status: null, payment_status: null }]);
      await runner.query(`INSERT INTO history_upgrade.history_order_events(order_id,status,payment_status,event_type,changed_by_user_id)
        SELECT id,status,payment_status,'created',created_by_user_id FROM history_upgrade.history_orders WHERE status IS NULL`);
      await expect(tracking.down(runner)).rejects.toThrow('sin seguimiento');
    } finally {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      await runner.release();
      await source.destroy();
    }
  });
});
