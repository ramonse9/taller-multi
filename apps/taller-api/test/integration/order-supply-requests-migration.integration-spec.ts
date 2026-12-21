import { DataSource } from 'typeorm';
import { OrderSupplyRequests1700000063000 } from '../../src/database/migrations/public/1700000063000-order-supply-requests';

it('migra órdenes existentes, exige una única orden local y protege las solicitudes al revertir', async () => {
  const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    await runner.startTransaction();
    await runner.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
      CREATE TABLE public.companies (id int PRIMARY KEY, schema_name text NOT NULL);
      CREATE TABLE public.users (id uuid PRIMARY KEY);
      INSERT INTO public.users VALUES(gen_random_uuid());
      CREATE TABLE public.tenant_schema_versions (
        company_id int, version int, migration_name text, PRIMARY KEY(company_id,version)
      );
      CREATE SCHEMA before_supplies;
      INSERT INTO public.companies VALUES (1,'before_supplies');
      INSERT INTO public.tenant_schema_versions VALUES (1,36,'tenant-base-v36');
      CREATE TABLE before_supplies.employees(id uuid PRIMARY KEY);
      INSERT INTO before_supplies.employees VALUES(gen_random_uuid());
      CREATE TABLE before_supplies.orders(id uuid PRIMARY KEY);
      INSERT INTO before_supplies.orders VALUES(gen_random_uuid());
      CREATE TABLE before_supplies.history_orders(id uuid PRIMARY KEY);
      INSERT INTO before_supplies.history_orders VALUES(gen_random_uuid());`);
    const migration = new OrderSupplyRequests1700000063000();
    await migration.up(runner);
    const insert = (service: string, history: string) =>
      runner.query(`INSERT INTO before_supplies.order_supply_requests
        (service_order_id, history_order_id, description, quantity, unit,
         created_by_user_id, created_by_employee_id, created_by_name)
        SELECT ${service}, ${history}, 'Aceite', 1, 'L', u.id, e.id, 'Ana'
        FROM before_supplies.employees e, public.users u,
             before_supplies.orders o, before_supplies.history_orders h`);
    for (const [service, history, code] of [
      ['NULL', 'NULL', '23514'],
      ['o.id', 'h.id', '23514'],
      ['h.id', 'NULL', '23503'],
    ] as const) {
      await runner.query('SAVEPOINT invalid');
      await expect(insert(service, history)).rejects.toMatchObject({ code });
      await runner.query('ROLLBACK TO SAVEPOINT invalid');
    }
    await runner.query('SAVEPOINT empty');
    await insert('NULL', 'h.id');
    await insert('o.id', 'NULL');
    await expect(migration.down(runner)).rejects.toThrow('Existen solicitudes');
    await runner.query('ROLLBACK TO SAVEPOINT empty');
    await migration.down(runner);
    expect(await runner.query('SELECT version FROM public.tenant_schema_versions')).toEqual([
      { version: 36 },
    ]);
    expect(await runner.query('SELECT * FROM before_supplies.orders')).toHaveLength(1);
    expect(await runner.query('SELECT * FROM before_supplies.history_orders')).toHaveLength(1);
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await source.destroy();
  }
});
