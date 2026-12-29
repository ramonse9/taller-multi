import { DataSource } from 'typeorm';
import { OrderObservations1700000064000 } from '../../src/database/migrations/public/1700000064000-order-observations';
import { orderSupplyRequestStatements } from '../../src/database/tenant/order-supply-request-schema';

it('convierte insumos sin perder autoría y admite observaciones en ambas modalidades por taller', async () => {
  const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    await runner.startTransaction();
    await runner.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
      CREATE TABLE public.companies (id int PRIMARY KEY, schema_name text NOT NULL);
      CREATE TABLE public.users (id uuid PRIMARY KEY);
      INSERT INTO public.users VALUES (gen_random_uuid());
      CREATE TABLE public.tenant_schema_versions (
        company_id int, version int, migration_name text, PRIMARY KEY(company_id,version)
      );
      INSERT INTO public.companies VALUES (1,'obs_a'),(2,'obs_b');
      INSERT INTO public.tenant_schema_versions VALUES (1,37,'tenant-base-v37'),(2,37,'tenant-base-v37')`);
    for (const schema of ['obs_a', 'obs_b']) {
      await runner.query(`CREATE SCHEMA ${schema}`);
      for (const table of ['employees', 'orders', 'history_orders']) {
        await runner.query(`CREATE TABLE ${schema}.${table}(id uuid PRIMARY KEY);
          INSERT INTO ${schema}.${table} VALUES(gen_random_uuid())`);
      }
      for (const sql of orderSupplyRequestStatements(schema)) await runner.query(sql);
    }

    const supply = (
      table: string,
      column: string,
      description: string,
      qty: string,
      unit: string,
    ) =>
      runner.query(
        `INSERT INTO obs_a.order_supply_requests
        (${column},description,quantity,unit,created_by_user_id,created_by_employee_id,created_by_name,created_at)
        SELECT o.id,$1,$2,$3,u.id,e.id,'Ana','2026-05-01T12:00:00Z'
        FROM obs_a.${table} o, public.users u, obs_a.employees e RETURNING *`,
        [description, qty, unit],
      );
    const [service] = await supply('orders', 'service_order_id', 'Aceite', '1.500', 'L');
    const [history] = await supply(
      'history_orders',
      'history_order_id',
      'Á'.repeat(300),
      '999999999.999',
      'u'.repeat(80),
    );
    const migration = new OrderObservations1700000064000();
    await migration.up(runner);
    expect(await runner.query('SELECT * FROM obs_a.order_observations ORDER BY id')).toEqual([
      { ...service, observation: 'Aceite — 1.5 L' },
      { ...history, observation: 'Á'.repeat(300) + ' — 999999999.999 ' + 'u'.repeat(80) },
    ]);
    expect(await runner.query('SELECT * FROM obs_b.order_observations')).toEqual([]);
    const [legacy] = await supply('orders', 'service_order_id', 'Filtro', '2', 'pzas');
    expect(
      await runner.query('SELECT observation FROM obs_a.order_observations WHERE id=$1', [
        legacy.id,
      ]),
    ).toEqual([{ observation: 'Filtro — 2 pzas' }]);
    await migration.down(runner);
    expect(await runner.query('SELECT * FROM obs_a.order_supply_requests ORDER BY id')).toEqual([
      service,
      history,
      legacy,
    ]);
    expect(await runner.query('SELECT version FROM public.tenant_schema_versions')).toEqual([
      { version: 37 },
      { version: 37 },
    ]);
    await migration.up(runner);

    const insert = (text: string, order = 'o.id', historyId = 'NULL', employee = 'e.id') =>
      runner.query(
        `INSERT INTO obs_b.order_observations
        (service_order_id,history_order_id,observation,created_by_user_id,created_by_employee_id,created_by_name)
        SELECT ${order},${historyId},$1,u.id,${employee},'Eva'
        FROM obs_b.orders o, obs_b.history_orders h, obs_b.employees e, public.users u RETURNING *`,
        [text],
      );
    for (const [action, code] of [
      [() => insert(' \t\n'), '23514'],
      [() => insert('x'.repeat(501)), '23514'],
      [() => insert('Sin orden', 'NULL'), '23514'],
      [() => insert('Dos órdenes', 'o.id', 'h.id'), '23514'],
      [() => insert('Ajena', '(SELECT id FROM obs_a.orders)'), '23503'],
      [() => insert('Ajeno', 'o.id', 'NULL', '(SELECT id FROM obs_a.employees)'), '23503'],
    ] as const) {
      await runner.query('SAVEPOINT invalid');
      await expect(action()).rejects.toMatchObject({ code });
      await runner.query('ROLLBACK TO SAVEPOINT invalid');
    }
    for (const args of [
      ['🚙'.repeat(500)],
      ['Segunda\nobservación'],
      ['Historial', 'NULL', 'h.id'],
    ] as const) {
      const [saved] = await insert(args[0], args[1], args[2]);
      expect(saved).toMatchObject({
        observation: args[0],
        created_at: expect.any(Date),
        created_by_name: 'Eva',
        quantity: null,
        unit: null,
      });
    }
    await expect(migration.down(runner)).rejects.toThrow('Existen observaciones');
    expect(await runner.query('SELECT id FROM obs_a.order_observations')).toHaveLength(3);
    expect(await runner.query('SELECT id FROM obs_b.order_observations')).toHaveLength(3);
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await source.destroy();
  }
});
