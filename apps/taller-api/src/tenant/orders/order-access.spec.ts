import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PermissionCode } from '../../permissions/permission.types';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { SubscriptionPlanCode, SubscriptionSummary } from '../../subscriptions/subscription.types';
import { OrderStatus } from './dto/order.dto';
import {
  assertObservationCapture,
  assertOperationalEdit,
  assertOrderAssignment,
  assertOrderRead,
  operationalEditBlock,
  orderReadAccess,
  serviceOrderAccess,
  workerOrderScope,
} from './order-access';

const assignment = { enabled: true, workerAccessEnabled: true, assigneeRequired: false };
function actor(
  planCode: SubscriptionPlanCode,
  role = PlatformRole.User,
  permissions: PermissionCode[] = ['orders.view', 'orders.edit'],
  overrides: Partial<SubscriptionSummary> = {},
) {
  return {
    role,
    permissions,
    companyId: 'taller',
    subscription: {
      companyId: 'taller',
      planCode,
      usable: true,
      status: 'active',
      readOnlyFeatures: [],
      features: [planCode === 'history' ? 'history_orders' : 'service_orders'],
      orderAssignment: assignment,
      ...overrides,
    },
  } as AuthenticatedUser;
}
const service = { mode: 'monetary', status: OrderStatus.InProgress, isPaid: false } as const;
const simple = {
  mode: 'simple',
  status: OrderStatus.InProgress,
  operationalStatusEnabled: true,
} as const;

describe('Acceso a órdenes según la suscripción actual y la modalidad original', () => {
  it.each(['essential', 'control', 'invoicing'] as const)(
    '%s conserva la consulta y edición de Historial sin cambiar la modalidad',
    (plan) => {
      const editor = actor(plan);
      expect(orderReadAccess(editor)).toEqual({ history: true, service: true });
      expect(operationalEditBlock(editor, simple)).toBeNull();
      expect(operationalEditBlock(editor, service)).toBeNull();
    },
  );

  it('al bajar a Historial admite la proyección pero no la edición general de servicio', () => {
    const admin = actor('history', PlatformRole.CompanyAdmin, [], {
      readOnlyFeatures: ['service_orders'],
    });
    expect(assertOrderRead(admin, 'history').service).toBe(false);
    expect(() => assertOrderRead(admin, 'service')).toThrow(ForbiddenException);
    expect(() => assertOperationalEdit(admin, service)).toThrow(ForbiddenException);
    expect(() => assertOperationalEdit(admin, simple)).not.toThrow();
  });

  it('limita la corrección operativa al editor de Historial sin habilitar la edición general', () => {
    const correction = { ...service, view: 'service_history' } as const;
    const editor = actor('history');
    expect(() => assertOperationalEdit(editor, correction)).not.toThrow();
    expect(operationalEditBlock(editor, service)).toBe('forbidden');
    for (const denied of [
      actor('essential'),
      actor('history', PlatformRole.User, ['orders.view']),
      actor('history', PlatformRole.Worker),
      actor('history', PlatformRole.User, ['orders.edit'], { companyId: 'otro' }),
    ]) {
      expect(() => assertOperationalEdit(denied, correction)).toThrow(ForbiddenException);
    }
    for (const blocked of [
      { ...correction, isPaid: true },
      { ...correction, status: OrderStatus.Completed },
      { ...correction, status: OrderStatus.Cancelled },
    ]) {
      expect(() => assertOperationalEdit(editor, blocked)).toThrow(
        'Esta orden no permite modificar los datos del servicio',
      );
    }
  });

  it('Historial conserva su límite aunque se mezcle una capacidad monetaria anterior', () => {
    const user = actor('history', PlatformRole.CompanyAdmin, [], {
      features: ['history_orders', 'service_orders', 'inventory'],
      readOnlyFeatures: ['invoicing'],
    });
    expect(orderReadAccess(user)).toEqual({ history: true, service: false });
    expect(() => serviceOrderAccess(user)).toThrow(ForbiddenException);
    expect(() => assertOperationalEdit(user, service)).toThrow(ForbiddenException);
  });

  it('exige el módulo y el permiso para los datos de inventario y facturación', () => {
    const settings: Partial<SubscriptionSummary> = {
      features: ['service_orders', 'inventory'],
      readOnlyFeatures: ['invoicing'],
    };
    const viewer = actor('control', PlatformRole.User, ['orders.view'], settings);
    expect(serviceOrderAccess(viewer)).toEqual({
      inventory: true,
      viewInventory: false,
      billing: false,
    });
    const admin = actor('control', PlatformRole.CompanyAdmin, [], settings);
    expect(serviceOrderAccess(admin)).toEqual({
      inventory: true,
      viewInventory: true,
      billing: true,
    });
    expect(serviceOrderAccess(actor('essential', PlatformRole.CompanyAdmin))).toEqual({
      inventory: false,
      viewInventory: false,
      billing: false,
    });
  });

  it('separa consulta, edición, asignación y permisos de cobro', () => {
    const viewer = actor('essential', PlatformRole.Admin, ['orders.view', 'orders.manage_payment']);
    expect(orderReadAccess(viewer).service).toBe(true);
    expect(() => assertOperationalEdit(viewer, service)).toThrow(ForbiddenException);
    expect(() => assertOrderAssignment(viewer, assignment, service.status)).toThrow(
      ForbiddenException,
    );
    const editor = actor('essential', PlatformRole.User, ['orders.edit']);
    expect(orderReadAccess(editor).history).toBe(false);
    expect(() => assertOperationalEdit(editor, service)).not.toThrow();
    expect(() =>
      assertOrderAssignment(editor, { ...assignment, enabled: false }, service.status),
    ).toThrow(ForbiddenException);
  });

  it.each([{ companyId: 'otro' }, { usable: false }, { features: [] }])(
    'rechaza una suscripción sin acceso al taller %j',
    (settings) => {
      const admin = actor('history', PlatformRole.CompanyAdmin, [], settings);
      expect(orderReadAccess(admin)).toEqual({ history: false, service: false });
      expect(operationalEditBlock(admin, simple)).toBe('forbidden');
      expect(() => assertOrderAssignment(admin, assignment, null)).toThrow(ForbiddenException);
      const worker = actor('history', PlatformRole.Worker, [], settings);
      expect(() => workerOrderScope(worker, assignment, 'empleado')).toThrow(UnauthorizedException);
    },
  );

  it('distingue el bloqueo por pago o cierre del permiso para asignar', () => {
    const admin = actor('essential', PlatformRole.CompanyAdmin, []);
    expect(operationalEditBlock(admin, { ...service, isPaid: true })).toBe('paid');
    expect(operationalEditBlock(admin, { ...service, status: OrderStatus.Completed })).toBe(
      'closed',
    );
    expect(() => assertOrderAssignment(admin, assignment, OrderStatus.Completed)).not.toThrow();
    expect(() => assertOrderAssignment(admin, assignment, OrderStatus.Cancelled)).toThrow(
      BadRequestException,
    );
  });

  it('respeta el seguimiento opcional sin interpretar un estatus nulo como cierre', () => {
    const editor = actor('history');
    const closed = { ...simple, status: OrderStatus.Completed };
    expect(operationalEditBlock(editor, closed)).toBe('closed');
    expect(operationalEditBlock(editor, { ...closed, operationalStatusEnabled: false })).toBeNull();
    expect(operationalEditBlock(editor, { ...simple, status: null })).toBeNull();
  });

  it.each(['history', 'essential'] as const)(
    'limita al colaborador a Mis órdenes en %s',
    (plan) => {
      const worker = actor(plan, PlatformRole.Worker);
      expect(orderReadAccess(worker)).toEqual({ history: false, service: false });
      expect(() => assertOperationalEdit(worker, simple)).toThrow(ForbiddenException);
      expect(() => assertOrderAssignment(worker, assignment, null)).toThrow(ForbiddenException);
      expect(workerOrderScope(worker, assignment, 'empleado')).toEqual({
        employeeId: 'empleado',
        historyOnly: plan === 'history',
      });
      expect(() => workerOrderScope(worker, assignment, null)).toThrow(UnauthorizedException);
      expect(() =>
        workerOrderScope(worker, { ...assignment, workerAccessEnabled: false }, 'empleado'),
      ).toThrow(UnauthorizedException);
      expect(() => workerOrderScope(actor(plan), assignment, 'empleado')).toThrow(
        UnauthorizedException,
      );
    },
  );

  it('permite capturar observaciones en órdenes asignadas salvo las canceladas', () => {
    for (const status of [null, OrderStatus.InProgress, OrderStatus.Completed])
      expect(() => assertObservationCapture(status)).not.toThrow();
    expect(() => assertObservationCapture(OrderStatus.Cancelled)).toThrow(BadRequestException);
  });
});
