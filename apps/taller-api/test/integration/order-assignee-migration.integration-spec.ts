import { DataSource } from 'typeorm';
import { OrderAssignee1700000061000 } from '../../src/database/migrations/public/1700000061000-order-assignee';

it('preserves both kinds of existing order and rejects rollback while assignments exist', async () => {
  const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    await runner.startTransaction();
    await runner.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
      CREATE TABLE public.companies (id integer PRIMARY KEY, schema_name text NOT NULL);
      CREATE TABLE public.tenant_schema_versions (company_id int, version int, migration_name text, PRIMARY KEY(company_id,version));
      CREATE SCHEMA workshop_before_assignment;
      INSERT INTO public.companies VALUES (1,'workshop_before_assignment');
      INSERT INTO public.tenant_schema_versions VALUES (1,35,'tenant-base-v35');
      CREATE TABLE workshop_before_assignment.employees(id uuid PRIMARY KEY);
      INSERT INTO workshop_before_assignment.employees VALUES(gen_random_uuid());
      CREATE TABLE workshop_before_assignment.orders(id int PRIMARY KEY);
      CREATE TABLE workshop_before_assignment.history_orders(id int PRIMARY KEY);
      INSERT INTO workshop_before_assignment.orders VALUES(1);
      INSERT INTO workshop_before_assignment.history_orders VALUES(2);`);
    const migration = new OrderAssignee1700000061000();
    await migration.up(runner);
    for (const table of ['orders', 'history_orders']) {
      expect(
        await runner.query(`SELECT assignee_id FROM workshop_before_assignment.${table}`),
      ).toEqual([{ assignee_id: null }]);
    }
    await runner.query(
      'UPDATE workshop_before_assignment.history_orders SET assignee_id = (SELECT id FROM workshop_before_assignment.employees)',
    );
    await runner.query('SAVEPOINT assigned');
    await expect(migration.down(runner)).rejects.toThrow('responsable asignado');
    await runner.query('ROLLBACK TO SAVEPOINT assigned');
    await runner.query('UPDATE workshop_before_assignment.history_orders SET assignee_id=NULL');
    await migration.down(runner);
    expect(await runner.query('SELECT * FROM workshop_before_assignment.orders')).toEqual([
      { id: 1 },
    ]);
    expect(await runner.query('SELECT * FROM workshop_before_assignment.history_orders')).toEqual([
      { id: 2 },
    ]);
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await source.destroy();
  }
});
