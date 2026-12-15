import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { OrderReminders1700000056000 } from '../../src/database/migrations/public/1700000056000-order-reminders';
import {
  orderReminderTiming,
  workshopReminderCalendar,
} from '../../src/tenant/order-reminders/order-reminder-calendar';
import { OrderReminderStatus } from '../../src/tenant/order-reminders/order-reminder.model';

it('migrates existing workshops and keeps reminder ownership and local dates correct', async () => {
  const source = new DataSource({ type: 'postgres', url: process.env.TEST_DATABASE_URL });
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    await runner.startTransaction();
    await runner.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;
      CREATE TABLE public.companies (id uuid PRIMARY KEY, schema_name text NOT NULL);
      CREATE TABLE public.tenant_schema_versions (
        company_id uuid NOT NULL, version integer NOT NULL, migration_name text NOT NULL,
        PRIMARY KEY (company_id, version)
      );
      CREATE TABLE public.users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL,
        role text NOT NULL, timezone_code text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE SCHEMA reminders_alpha;
      CREATE SCHEMA reminders_beta;
      CREATE TABLE reminders_alpha.orders(id uuid PRIMARY KEY);
      CREATE TABLE reminders_alpha.history_orders(id uuid PRIMARY KEY);
      CREATE TABLE reminders_beta.orders(id uuid PRIMARY KEY);
      CREATE TABLE reminders_beta.history_orders(id uuid PRIMARY KEY);`);
    const alpha = randomUUID();
    const beta = randomUUID();
    const serviceOrder = randomUUID();
    const historyOrder = randomUUID();
    const foreignOrder = randomUUID();
    await runner.query(
      "INSERT INTO public.companies VALUES ($1, 'reminders_alpha'), ($2, 'reminders_beta')",
      [alpha, beta],
    );
    await runner.query(
      "INSERT INTO public.tenant_schema_versions VALUES ($1, 33, 'tenant-base-v33'), ($2, 33, 'tenant-base-v33')",
      [alpha, beta],
    );
    await runner.query(
      `INSERT INTO public.users(company_id, role, timezone_code) VALUES
      ($1, 'company_admin', 'America/Mazatlan'), ($1, 'user', 'America/Mexico_City'),
      ($2, 'company_admin', 'America/Mexico_City')`,
      [alpha, beta],
    );
    await runner.query('INSERT INTO reminders_alpha.orders VALUES ($1)', [serviceOrder]);
    await runner.query('INSERT INTO reminders_alpha.history_orders VALUES ($1)', [historyOrder]);
    await runner.query('INSERT INTO reminders_beta.orders VALUES ($1)', [foreignOrder]);

    const migration = new OrderReminders1700000056000();
    await migration.up(runner);
    expect(
      await runner.query(
        'SELECT count(*)::int AS total FROM public.tenant_schema_versions WHERE version = 34',
      ),
    ).toEqual([{ total: 2 }]);
    expect(await runner.query('SELECT id FROM reminders_alpha.orders')).toEqual([
      { id: serviceOrder },
    ]);
    const insert = `INSERT INTO reminders_alpha.order_reminders(service_order_id, history_order_id, message, due_on)
      VALUES ($1, $2, $3, DATE '2026-12-13') RETURNING id, due_on::text, status`;
    const [followUp] = await runner.manager.query<
      Array<{ id: string; due_on: string; status: OrderReminderStatus }>
    >(insert, [serviceOrder, null, 'Revisar frenos']);
    expect(followUp).toMatchObject({ due_on: '2026-12-13', status: 'pending' });
    await runner.query(insert, [serviceOrder, null, 'Revisar suspensión']);
    await runner.query(insert, [null, historyOrder, 'x'.repeat(200)]);
    expect(
      await runner.query(
        'SELECT count(*)::int AS total FROM reminders_alpha.order_reminders WHERE service_order_id = $1',
        [serviceOrder],
      ),
    ).toEqual([{ total: 2 }]);
    expect(await runner.query('SELECT * FROM reminders_beta.order_reminders')).toEqual([]);
    await expect(migration.down(runner)).rejects.toThrow('contiene recordatorios');

    for (const [parameters, code] of [
      [[null, null, 'Sin orden'], '23514'],
      [[serviceOrder, historyOrder, 'Dos órdenes'], '23514'],
      [[foreignOrder, null, 'Orden de otro taller'], '23503'],
      [[null, foreignOrder, 'Modalidad incorrecta'], '23503'],
      [[serviceOrder, null, ' \t\n'], '23514'],
      [[serviceOrder, null, 'x'.repeat(201)], '22001'],
    ] as const) {
      await runner.query('SAVEPOINT invalid_reminder');
      await expect(runner.query(insert, [...parameters])).rejects.toMatchObject({ code });
      await runner.query('ROLLBACK TO SAVEPOINT invalid_reminder');
    }

    const now = new Date('2026-12-14T06:30:00Z');
    const calendarAlpha = await workshopReminderCalendar(runner, alpha, now);
    const calendarBeta = await workshopReminderCalendar(runner, beta, now);
    expect(calendarAlpha).toEqual({ localDate: '2026-12-13', upcomingFrom: '2026-12-20' });
    expect(calendarBeta).toEqual({ localDate: '2026-12-14', upcomingFrom: '2026-12-21' });
    expect(await workshopReminderCalendar(runner, alpha, new Date('2028-02-25T12:00:00Z')))
      .toEqual({ localDate: '2028-02-25', upcomingFrom: '2028-03-03' });
    const reminder = { dueOn: followUp!.due_on, status: followUp!.status };
    expect(orderReminderTiming(reminder, calendarAlpha)).toBe('today');
    expect(orderReminderTiming(reminder, calendarBeta)).toBe('overdue');
    expect(orderReminderTiming({ ...reminder, dueOn: '2026-12-19' }, calendarAlpha))
      .toBe('pending');
    expect(orderReminderTiming({ ...reminder, dueOn: '2026-12-20' }, calendarAlpha))
      .toBe('upcoming');
    expect(orderReminderTiming({ ...reminder, dueOn: '2026-12-20' }, calendarBeta))
      .toBe('pending');
    for (const status of [OrderReminderStatus.Attended, OrderReminderStatus.Cancelled]) {
      await runner.query('UPDATE reminders_alpha.order_reminders SET status = $1 WHERE id = $2', [
        status,
        followUp!.id,
      ]);
      expect(orderReminderTiming({ ...reminder, status }, calendarBeta)).toBeNull();
    }

    await runner.query('DELETE FROM reminders_alpha.order_reminders');
    await migration.down(runner);
    expect(
      await runner.query(
        "SELECT to_regclass('reminders_alpha.order_reminders') IS NULL AS removed",
      ),
    ).toEqual([{ removed: true }]);
    expect(await runner.query('SELECT id FROM reminders_alpha.history_orders')).toEqual([
      { id: historyOrder },
    ]);
    expect(
      await runner.query('SELECT DISTINCT version FROM public.tenant_schema_versions'),
    ).toEqual([{ version: 33 }]);
  } finally {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    await runner.release();
    await source.destroy();
  }
});
