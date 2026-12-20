import { DataSource } from 'typeorm';
import { CollaboratorRegistry1700000060000 } from '../../src/database/migrations/public/1700000060000-collaborator-registry';

it('conserva los empleados existentes y admite altas sin fecha de contratación', async () => {
  const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    await runner.startTransaction();
    await runner.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
      CREATE TABLE public.companies(id integer PRIMARY KEY, schema_name text NOT NULL);
      CREATE TABLE public.tenant_schema_versions(company_id integer, version integer, migration_name text, PRIMARY KEY(company_id, version));
      CREATE SCHEMA colab_prueba;
      CREATE TABLE colab_prueba.employees(id integer PRIMARY KEY, full_name text, hired_on date NOT NULL);
      INSERT INTO public.companies VALUES (1, 'colab_prueba');
      INSERT INTO public.tenant_schema_versions VALUES (1, 34, 'tenant-base-v34');
      INSERT INTO colab_prueba.employees VALUES (1, 'Rosa Valdez', '2024-03-20');`);
    const migration = new CollaboratorRegistry1700000060000();
    await migration.up(runner);
    expect(
      await runner.query('SELECT id, full_name, hired_on::text FROM colab_prueba.employees'),
    ).toEqual([{ id: 1, full_name: 'Rosa Valdez', hired_on: '2024-03-20' }]);
    await runner.query(
      "INSERT INTO colab_prueba.employees(id, full_name) VALUES (2, 'Lucas Díaz')",
    );
    await runner.query('SAVEPOINT rollback_check');
    await expect(migration.down(runner)).rejects.toMatchObject({ code: '23502' });
    await runner.query('ROLLBACK TO SAVEPOINT rollback_check');
    expect(await runner.query('SELECT hired_on FROM colab_prueba.employees WHERE id = 2')).toEqual([
      { hired_on: null },
    ]);
    await runner.query("UPDATE colab_prueba.employees SET hired_on = '2025-01-10' WHERE id = 2");
    await migration.down(runner);
    expect(await runner.query('SELECT version FROM public.tenant_schema_versions')).toEqual([
      { version: 34 },
    ]);
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await source.destroy();
  }
});
