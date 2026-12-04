import { DataSource } from 'typeorm';
import { HistoryOrders1700000049000 } from '../../src/database/migrations/public/1700000049000-history-orders';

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
        CREATE TABLE history_upgrade.orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), folio bigint GENERATED ALWAYS AS IDENTITY UNIQUE, status text, total numeric(14,2), is_paid boolean);
        CREATE TABLE history_upgrade.order_items(order_id uuid REFERENCES history_upgrade.orders(id), quantity numeric, description text);
        INSERT INTO public.companies VALUES(gen_random_uuid(),'history_upgrade');
        INSERT INTO public.tenant_schema_versions SELECT id,29,'tenant-base-v29' FROM public.companies;
        INSERT INTO public.users VALUES(gen_random_uuid());
        INSERT INTO history_upgrade.customers DEFAULT VALUES;
        INSERT INTO history_upgrade.vehicles DEFAULT VALUES;
        INSERT INTO history_upgrade.orders(status,total,is_paid) VALUES ('completed',120,true);
        INSERT INTO history_upgrade.order_items SELECT id,1,'Servicio anterior' FROM history_upgrade.orders;`);
      const original = () =>
        runner.manager.query<unknown[]>(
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
    } finally {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      await runner.release();
      await source.destroy();
    }
  });
});
