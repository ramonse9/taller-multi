import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource, QueryRunner } from 'typeorm';
import { RolesGuard } from '../auth/roles';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { PermissionsService } from '../permissions/permissions.service';
import { PermissionGuard } from '../permissions/permission.guard';
import { PlatformRole } from '../platform-users/entities/platform-user.entity';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { SubscriptionGuard } from '../subscriptions/subscription.guard';
import { SubscriptionSummary } from '../subscriptions/subscription.types';
import { TenantSessionService } from '../tenant/tenant-session.service';
import { OrderPdfAccess, OrderPdfScope } from './order-pdf-access';
import { OrderPdfPolicyService } from './order-pdf-policy.service';

@OrderPdfAccess('order')
class OrderController {}
@OrderPdfAccess('vehicle-history')
class HistoryController {}

describe('Order PDF authorization', () => {
  const db = {} as DataSource;
  const permissions = new PermissionsService(db);
  const subscriptions = new SubscriptionsService(db);
  const runner = {} as QueryRunner;
  const tenant = {
    run: jest.fn(
      (user: AuthenticatedUser, query: (runner: QueryRunner, schema: string) => Promise<unknown>) =>
        query(runner, user.companyId === 'a' ? '_001_mul_a' : '_002_mul_b'),
    ),
  };
  const policy = new OrderPdfPolicyService(
    permissions,
    subscriptions,
    tenant as unknown as TenantSessionService,
  );
  let current: SubscriptionSummary;
  let user: AuthenticatedUser;

  beforeEach(() => {
    jest.restoreAllMocks();
    tenant.run.mockClear();
    current = {
      companyId: 'a',
      orderAssignment: { enabled: false, assigneeRequired: false, workerAccessEnabled: false },
      planCode: 'history',
      status: 'active',
      usable: true,
      features: ['history_orders', 'vehicle_history'],
      readOnlyFeatures: [],
      planName: 'Historial',
      historyTrackOperationalStatus: false,
      historyTrackPayment: false,
      limits: { max_users: null, max_branches: null, max_monthly_invoices: 0 },
    };
    user = {
      companyId: 'a',
      role: PlatformRole.User,
      mustChangePassword: false,
      permissions: ['orders.view', 'vehicles.view'],
      subscription: current,
    } as AuthenticatedUser;
    jest.spyOn(subscriptions, 'getByCompanyId').mockImplementation(() => Promise.resolve(current));
  });

  it.each(['history', 'essential', 'control', 'invoicing'] as const)(
    'applies read permissions and visibility for plan %s',
    async (planCode) => {
      current.planCode = planCode;
      current.features = [
        planCode === 'history' ? 'history_orders' : 'service_orders',
        'vehicle_history',
      ];
      for (const role of [PlatformRole.User, PlatformRole.Admin, PlatformRole.CompanyAdmin]) {
        user.role = role;
        for (const scope of ['order', 'vehicle-history', 'customer-history'] as OrderPdfScope[]) {
          const result = await policy.run(user, scope, (_runner, _schema, visibility) =>
            Promise.resolve(visibility),
          );
          expect(result).toEqual({
            planCode,
            includeCustomer: scope !== 'vehicle-history',
            includeMonetaryAmounts: scope !== 'vehicle-history' && planCode !== 'history',
          });
        }
      }
    },
  );

  it('uses the fresh subscription after a downgrade and the server-resolved tenant schema', async () => {
    user.subscription = { ...current, features: ['service_orders'] };
    user.companySchema = '_999_mul_other';
    const query = jest.fn((_runner, _schema, visibility: unknown) => Promise.resolve(visibility));
    await expect(policy.run(user, 'order', query)).resolves.toEqual({
      planCode: 'history',
      includeCustomer: true,
      includeMonetaryAmounts: false,
    });
    expect(query).toHaveBeenCalledWith(runner, '_001_mul_a', expect.any(Object));
    expect(tenant.run.mock.calls[0]![0].subscription).toBe(current);
    tenant.run.mockRejectedValueOnce(new ForbiddenException('Plan changed under lock'));
    await expect(policy.run(user, 'order', query)).rejects.toThrow('Plan changed under lock');
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('never includes monetary data in Historial, even with a conflicting service capability', async () => {
    current.features.push('service_orders');
    for (const scope of ['order', 'customer-history'] as const) {
      const result = await policy.run(user, scope, (_runner, _schema, visibility) =>
        Promise.resolve(visibility),
      );
      expect(result.includeMonetaryAmounts).toBe(false);
    }
  });

  it('denies missing read permission, even for an admin with edit permission', async () => {
    user.role = PlatformRole.Admin;
    user.permissions = ['orders.edit', 'vehicles.view'];
    await expect(policy.run(user, 'order', () => Promise.resolve())).rejects.toThrow(
      ForbiddenException,
    );
    user.permissions = ['orders.view'];
    await expect(policy.run(user, 'vehicle-history', () => Promise.resolve())).rejects.toThrow(
      ForbiddenException,
    );
    user.role = PlatformRole.CompanyAdmin;
    await expect(
      policy.run(user, 'vehicle-history', () => Promise.resolve()),
    ).resolves.toBeUndefined();
  });

  it('rejects inactive plans, missing capabilities and cross-company contexts before data access', async () => {
    const query = jest.fn();
    for (const status of ['past_due', 'suspended', 'canceled'] as const) {
      current.status = status;
      current.usable = false;
      await expect(policy.run(user, 'order', query)).rejects.toThrow(ForbiddenException);
    }
    current.usable = true;
    current.status = 'active';
    current.features = [];
    current.readOnlyFeatures = ['service_orders'];
    await expect(policy.run(user, 'order', query)).rejects.toThrow(ForbiddenException);
    current.features = ['history_orders'];
    await expect(policy.run(user, 'customer-history', query)).rejects.toThrow(ForbiddenException);
    current.companyId = 'b';
    await expect(policy.run(user, 'order', query)).rejects.toThrow(ForbiddenException);
    current.companyId = 'a';
    user.role = PlatformRole.PlatformAdmin;
    await expect(policy.run(user, 'order', query)).rejects.toThrow(ForbiddenException);
    user.role = PlatformRole.User;
    user.mustChangePassword = true;
    await expect(policy.run(user, 'order', query)).rejects.toThrow(ForbiddenException);
    user.mustChangePassword = false;
    user.companyId = null;
    await expect(policy.run(user, 'order', query)).rejects.toThrow(ForbiddenException);
    expect(query).not.toHaveBeenCalled();
    expect(tenant.run).not.toHaveBeenCalled();
  });

  it('composes the existing roles, subscription and permission guards for dedicated PDF controllers', async () => {
    const reflector = new Reflector();
    const request = { user };
    const context = (controller: unknown) =>
      ({
        getHandler: () => function handler() {},
        getClass: () => controller,
        switchToHttp: () => ({ getRequest: () => request }),
      }) as unknown as ExecutionContext;
    const roles = new RolesGuard(reflector);
    const plan = new SubscriptionGuard(reflector, subscriptions);
    const permission = new PermissionGuard(reflector);
    expect(roles.canActivate(context(OrderController))).toBe(true);
    await expect(plan.canActivate(context(OrderController))).resolves.toBe(true);
    expect(permission.canActivate(context(OrderController))).toBe(true);
    user.permissions = ['orders.view'];
    expect(() => permission.canActivate(context(HistoryController))).toThrow(ForbiddenException);
    current.features = ['history_orders'];
    await expect(plan.canActivate(context(HistoryController))).rejects.toThrow(ForbiddenException);
    user.role = PlatformRole.PlatformAdmin;
    expect(() => roles.canActivate(context(OrderController))).toThrow(ForbiddenException);
  });
});
