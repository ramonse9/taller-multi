import { DataSource } from 'typeorm';
import { OrderWorkOverride1700000066000 } from '../../src/database/migrations/public/1700000066000-order-work-override';

it('conserva las órdenes anteriores y bloquea la reversión si algún taller tiene correcciones', async () => {
  const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    await runner.startTransaction();
    await runner.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
      CREATE TABLE public.companies (id int PRIMARY KEY, schema_name text NOT NULL);
      CREATE TABLE public.tenant_schema_versions (company_id int, version int, migration_name text, PRIMARY KEY(company_id,version));
      INSERT INTO public.companies VALUES (1,'workshop_a'), (2,'workshop_b');
      INSERT INTO public.tenant_schema_versions VALUES (1,38,'tenant-base-v38'), (2,38,'tenant-base-v38');`);
    const schemas = ['workshop_a', 'workshop_b'];
    for (const schema of schemas) {
      await runner.query(`CREATE SCHEMA ${schema};
        CREATE TABLE ${schema}.orders(id int PRIMARY KEY, total int);
        INSERT INTO ${schema}.orders VALUES (1,250);`);
    }
    const migration = new OrderWorkOverride1700000066000();
    await migration.up(runner);
    const versions = () =>
      runner.query(
        'SELECT max(version) AS version FROM public.tenant_schema_versions GROUP BY company_id',
      );
    expect(await versions()).toEqual([{ version: 39 }, { version: 39 }]);
    for (const schema of schemas) {
      expect(await runner.query(`SELECT * FROM ${schema}.orders`)).toEqual([
        { id: 1, total: 250, work_performed_override: null },
      ]);
    }
    await runner.query("UPDATE workshop_b.orders SET work_performed_override='Corrección'");
    await runner.query('SAVEPOINT corrected');
    await expect(migration.down(runner)).rejects.toThrow('correcciones');
    await runner.query('ROLLBACK TO SAVEPOINT corrected');
    expect(await runner.query('SELECT work_performed_override FROM workshop_b.orders')).toEqual([
      { work_performed_override: 'Corrección' },
    ]);
    await runner.query('UPDATE workshop_b.orders SET work_performed_override=NULL');
    await migration.down(runner);
    expect(await versions()).toEqual([{ version: 38 }, { version: 38 }]);
    for (const schema of schemas) {
      expect(await runner.query(`SELECT * FROM ${schema}.orders`)).toEqual([{ id: 1, total: 250 }]);
    }
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await source.destroy();
  }
});
