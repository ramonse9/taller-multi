import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { Company } from '../../src/companies/entities/company.entity';
import { WorkshopInformation1700000057000 } from '../../src/database/migrations/public/1700000057000-workshop-information';

it('adds optional workshop information while preserving company names, login codes and logos', async () => {
  const source = new DataSource({
    type: 'postgres',
    url: process.env.TEST_DATABASE_URL,
    entities: [Company],
  });
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    await runner.startTransaction();
    await runner.query(
      'ALTER TABLE IF EXISTS public.companies RENAME TO companies_before_workshop_test',
    );
    await runner.query(`CREATE TABLE public.companies (
      id uuid PRIMARY KEY,
      name varchar(150) NOT NULL UNIQUE,
      login_code varchar(40) NOT NULL UNIQUE,
      logo_public_id text UNIQUE
    )`);
    const original = {
      id: randomUUID(),
      name: 'Taller existente',
      loginCode: 'taller-existente',
      logoPublicId: 'workshops/original/logo',
    };
    const otherId = randomUUID();
    const insert =
      'INSERT INTO public.companies (id, name, login_code, logo_public_id) VALUES ($1, $2, $3, $4)';
    await runner.query(insert, [
      original.id,
      original.name,
      original.loginCode,
      original.logoPublicId,
    ]);

    const migration = new WorkshopInformation1700000057000();
    await migration.up(runner);
    await runner.query(insert, [otherId, 'Taller nuevo', 'taller-nuevo', null]);

    const repository = runner.manager.getRepository(Company);
    const read = (id: string) =>
      repository.findOneOrFail({
        where: { id },
        select: {
          id: true,
          name: true,
          loginCode: true,
          logoPublicId: true,
          displayName: true,
          contactAddress: true,
          contactPhone: true,
          contactEmail: true,
        },
      });
    const existing = await read(original.id);
    expect(existing).toMatchObject({
      ...original,
      displayName: null,
      contactAddress: null,
      contactPhone: null,
      contactEmail: null,
    });
    expect(existing.workshopDisplayName).toBe(original.name);
    existing.displayName = ' \t\n ';
    expect(existing.workshopDisplayName).toBe(original.name);

    const information = {
      displayName: '  Servicio del Pacífico  ',
      contactAddress: 'Calle Ejemplo 30\nMazatlán, Sinaloa',
      contactPhone: '+52 (669) 555 0100',
      contactEmail: 'taller@example.com',
    };
    await runner.query(
      `UPDATE public.companies
       SET display_name = $1, contact_address = $2, contact_phone = $3, contact_email = $4
       WHERE id = $5`,
      [...Object.values(information), original.id],
    );
    const updated = await read(original.id);
    expect(updated).toMatchObject({ ...original, ...information });
    expect(updated.workshopDisplayName).toBe('Servicio del Pacífico');
    const other = await read(otherId);
    expect(other.workshopDisplayName).toBe('Taller nuevo');
    expect(other).toMatchObject({
      displayName: null,
      contactAddress: null,
      contactPhone: null,
      contactEmail: null,
    });

    await migration.down(runner);
    expect(
      await runner.query('SELECT * FROM public.companies WHERE id = $1', [original.id]),
    ).toEqual([
      {
        id: original.id,
        name: original.name,
        login_code: original.loginCode,
        logo_public_id: original.logoPublicId,
      },
    ]);
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await source.destroy();
  }
});
