import { DataSource } from 'typeorm';
import { VehicleSerialLength1700000051000 } from '../../src/database/migrations/public/1700000051000-vehicle-serial-length';

describe('Vehicle serial migration', () => {
  it('widens named and generated constraints without changing data; refuses a lossy rollback', async () => {
    const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
    await source.initialize();
    const runner = source.createQueryRunner();
    try {
      await runner.connect();
      await runner.startTransaction();
      await runner.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
        CREATE TABLE public.companies(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), schema_name text);
        CREATE TABLE public.tenant_schema_versions(company_id uuid, version integer, migration_name text, PRIMARY KEY(company_id,version));`);
      for (const schema of ['serial_named', 'serial_generated']) {
        await runner.query(`CREATE SCHEMA ${schema};
          CREATE TABLE ${schema}.vehicles(id integer PRIMARY KEY, serial_number varchar(10),
            ${schema === 'serial_named' ? 'CONSTRAINT vehicles_serial_number_format' : ''}
            CHECK(serial_number IS NULL OR serial_number ~ '^[A-HJ-NPR-Z0-9]{10}$'));
          INSERT INTO ${schema}.vehicles VALUES(1,'JXMN109186'),(2,null);
          INSERT INTO public.companies(schema_name) VALUES('${schema}');`);
      }
      const migration = new VehicleSerialLength1700000051000();
      await migration.up(runner);
      for (const schema of ['serial_named', 'serial_generated']) {
        expect(
          await runner.query(`SELECT serial_number FROM ${schema}.vehicles ORDER BY id`),
        ).toEqual([{ serial_number: 'JXMN109186' }, { serial_number: null }]);
        await runner.query(`INSERT INTO ${schema}.vehicles VALUES(3,'1HGBH41JXMN109186')`);
        for (const invalid of ['A'.repeat(11), 'A'.repeat(16), 'I'.repeat(17), 'A'.repeat(18)]) {
          await runner.query('SAVEPOINT invalid_serial');
          await expect(
            runner.query(`INSERT INTO ${schema}.vehicles VALUES(4,$1)`, [invalid]),
          ).rejects.toThrow();
          await runner.query('ROLLBACK TO SAVEPOINT invalid_serial');
        }
      }
      await expect(migration.down(runner)).rejects.toThrow('contiene series de 17');
      for (const schema of ['serial_named', 'serial_generated'])
        await runner.query(`DELETE FROM ${schema}.vehicles WHERE id=3`);
      await migration.down(runner);
      await migration.up(runner);
    } finally {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      await runner.release();
      await source.destroy();
    }
  });
});
