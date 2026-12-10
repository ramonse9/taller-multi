import { DataSource } from 'typeorm';
import { CompanyLogo1700000054000 } from '../../src/database/migrations/public/1700000054000-company-logo';

describe('Company logo migration', () => {
  it('allows existing and new companies to omit the logo and keeps each reference unique', async () => {
    const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
    await source.initialize();
    const runner = source.createQueryRunner();
    try {
      await runner.connect();
      await runner.startTransaction();
      await runner.query(
        'ALTER TABLE IF EXISTS public.companies RENAME TO companies_before_logo_test',
      );
      await runner.query('CREATE TABLE public.companies (id integer PRIMARY KEY)');
      await runner.query('INSERT INTO public.companies (id) VALUES (1)');

      const migration = new CompanyLogo1700000054000();
      await migration.up(runner);
      await runner.query('INSERT INTO public.companies (id) VALUES (2)');
      expect(await runner.query('SELECT * FROM public.companies ORDER BY id')).toEqual([
        { id: 1, logo_public_id: null },
        { id: 2, logo_public_id: null },
      ]);

      const setLogo = 'UPDATE public.companies SET logo_public_id = $1 WHERE id = $2';
      await runner.query(setLogo, ['workshops/first/logo', 1]);
      await runner.query('SAVEPOINT duplicate_logo');
      await expect(runner.query(setLogo, ['workshops/first/logo', 2])).rejects.toMatchObject({
        code: '23505',
      });
      await runner.query('ROLLBACK TO SAVEPOINT duplicate_logo');

      await migration.down(runner);
      expect(await runner.query('SELECT * FROM public.companies ORDER BY id')).toEqual([
        { id: 1 },
        { id: 2 },
      ]);
    } finally {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      await runner.release();
      await source.destroy();
    }
  });
});
