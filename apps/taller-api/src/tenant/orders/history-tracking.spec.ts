import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PlatformRole } from '../../platform-users/entities/platform-user.entity';
import { PermissionCode } from '../../permissions/permission.types';
import { OrderStatus } from './dto/order.dto';
import { assertHistoryFilters, historyActions } from './history-tracking';

const user = (...permissions: PermissionCode[]) =>
  ({
    role: PlatformRole.User,
    permissions,
    companyId: 'tenant',
    subscription: { companyId: 'tenant', usable: true, features: ['history_orders'] },
  }) as AuthenticatedUser;

describe('History tracking rules', () => {
  it.each([
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ])('validates filters independently: %s/%s', (operationalStatusEnabled, paymentEnabled) => {
    const settings = { operationalStatusEnabled, paymentEnabled };
    expect(() => assertHistoryFilters(settings, {})).not.toThrow();
    if (operationalStatusEnabled)
      expect(() => assertHistoryFilters(settings, { status: 'completed' })).not.toThrow();
    else expect(() => assertHistoryFilters(settings, { status: 'completed' })).toThrow('estatus');
    if (paymentEnabled)
      expect(() => assertHistoryFilters(settings, { paymentStatus: 'paid' })).not.toThrow();
    else expect(() => assertHistoryFilters(settings, { paymentStatus: 'paid' })).toThrow('pago');
  });
  it('allows editing untracked orders and ignores old statuses while disabled', () => {
    const editor = user('orders.edit', 'orders.change_status');
    expect(
      historyActions(
        editor,
        { operationalStatusEnabled: false, paymentEnabled: false },
        OrderStatus.Completed,
      ),
    ).toEqual({ edit: true, changePayment: false, allowedStatuses: [] });
    const active = historyActions(
      editor,
      { operationalStatusEnabled: true, paymentEnabled: true },
      null,
    );
    expect(active.edit).toBe(true);
    expect(active.changePayment).toBe(true);
    expect(active.allowedStatuses).toEqual([OrderStatus.InProgress, OrderStatus.Completed]);
    expect(
      historyActions(
        editor,
        { operationalStatusEnabled: true, paymentEnabled: true },
        OrderStatus.Completed,
      ).edit,
    ).toBe(false);
  });
  it('keeps read-only users read-only and requires cancellation permission', () => {
    const settings = { operationalStatusEnabled: true, paymentEnabled: true };
    expect(historyActions(user('orders.view'), settings, null)).toEqual({
      edit: false,
      changePayment: false,
      allowedStatuses: [],
    });
    expect(
      historyActions(user('orders.change_status', 'orders.cancel'), settings, null).allowedStatuses,
    ).toContain(OrderStatus.Cancelled);
  });
});
