import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrderAssignmentSettings1700000059000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE public.subscription_plans
      ADD COLUMN order_assignment_enabled boolean NOT NULL DEFAULT false,
      ADD COLUMN order_assignee_required boolean NOT NULL DEFAULT false,
      ADD COLUMN worker_order_access_enabled boolean NOT NULL DEFAULT false,
      ADD CONSTRAINT subscription_plans_order_assignment_check CHECK (
        order_assignment_enabled OR (NOT order_assignee_required AND NOT worker_order_access_enabled)
      )`);
    await runner.query(`ALTER TABLE public.company_subscriptions
      ADD COLUMN order_assignment_enabled_override boolean,
      ADD COLUMN order_assignee_required_override boolean,
      ADD COLUMN worker_order_access_enabled_override boolean`);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE public.company_subscriptions
      DROP COLUMN worker_order_access_enabled_override,
      DROP COLUMN order_assignee_required_override,
      DROP COLUMN order_assignment_enabled_override`);
    await runner.query(`ALTER TABLE public.subscription_plans
      DROP CONSTRAINT subscription_plans_order_assignment_check,
      DROP COLUMN worker_order_access_enabled,
      DROP COLUMN order_assignee_required,
      DROP COLUMN order_assignment_enabled`);
  }
}
