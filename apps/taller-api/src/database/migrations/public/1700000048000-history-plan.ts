import { MigrationInterface, QueryRunner } from 'typeorm';

export class HistoryPlan1700000048000 implements MigrationInterface {
  name = 'HistoryPlan1700000048000';

  async up(runner: QueryRunner): Promise<void> {
    // Move the highest position first: sort_order is positive and immediately unique.
    await runner.query(`
      DO $$
      DECLARE plan record;
      BEGIN
        FOR plan IN SELECT code FROM public.subscription_plans ORDER BY sort_order DESC LOOP
          UPDATE public.subscription_plans SET sort_order = sort_order + 1 WHERE code = plan.code;
        END LOOP;
      END $$
    `);
    await runner.query(`
      INSERT INTO public.subscription_plans(code, name, description, sort_order)
      VALUES ('history', 'Historial', 'Clientes, vehículos y trabajos realizados sin importes.', 1)
    `);
    await runner.query(`
      ALTER TABLE public.subscription_plan_features
      ADD COLUMN read_only boolean NOT NULL DEFAULT false
    `);
    await runner.query(`
      INSERT INTO public.subscription_features(code, name, description)
      VALUES ('history_orders', 'Órdenes de historial', 'Registro y consulta de trabajos sin importes.')
    `);
    await runner.query(`
      INSERT INTO public.subscription_plan_features(plan_code, feature_code, read_only) VALUES
        ('history', 'customer_history', false),
        ('history', 'vehicle_history', false),
        ('history', 'history_orders', false),
        ('history', 'user_management', false),
        ('history', 'vehicle_catalog', true)
    `);
    await runner.query(`
      INSERT INTO public.subscription_plan_limits(plan_code, limit_code, limit_value)
      SELECT 'history', limit_code, limit_value FROM public.subscription_plan_limits
      WHERE plan_code = 'essential' AND limit_code IN ('max_users', 'max_branches')
      UNION ALL SELECT 'history', 'max_monthly_invoices', 0
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    // Foreign keys protect both active assignments and past subscription events.
    await runner.query("DELETE FROM public.subscription_plans WHERE code = 'history'");
    await runner.query("DELETE FROM public.subscription_features WHERE code = 'history_orders'");
    await runner.query('ALTER TABLE public.subscription_plan_features DROP COLUMN read_only');
    await runner.query(`
      DO $$
      DECLARE plan record;
      BEGIN
        FOR plan IN SELECT code FROM public.subscription_plans ORDER BY sort_order LOOP
          UPDATE public.subscription_plans SET sort_order = sort_order - 1 WHERE code = plan.code;
        END LOOP;
      END $$
    `);
  }
}
