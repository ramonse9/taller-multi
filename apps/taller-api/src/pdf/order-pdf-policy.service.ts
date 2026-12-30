import { ForbiddenException, Injectable } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { PermissionsService } from '../permissions/permissions.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { SubscriptionPlanCode } from '../subscriptions/subscription.types';
import { TenantSessionService } from '../tenant/tenant-session.service';
import { assertOrderRead } from '../tenant/orders/order-access';
import {
  ORDER_PDF_FEATURES,
  ORDER_PDF_ROLES,
  OrderPdfScope,
  orderPdfPermissions,
} from './order-pdf-access';

export interface OrderPdfVisibility {
  planCode: SubscriptionPlanCode;
  /** Only the original customer of the order, or the explicitly selected customer. */
  includeCustomer: boolean;
  /** Applies to monetary orders only; simple orders never acquire amounts. */
  includeMonetaryAmounts: boolean;
}

@Injectable()
export class OrderPdfPolicyService {
  constructor(
    private readonly permissions: PermissionsService,
    private readonly subscriptions: SubscriptionsService,
    private readonly tenant: TenantSessionService,
  ) {}

  /**
   * Runs PDF data queries in the authenticated tenant transaction, with a fresh
   * subscription checked again under the company lock by TenantSessionService.
   * Callers must use an explicit public-field projection: costs, profits, private
   * notes and photos are excluded even when the user can consult them elsewhere.
   */
  async run<T>(
    user: AuthenticatedUser,
    scope: OrderPdfScope,
    query: (runner: QueryRunner, schema: string, visibility: OrderPdfVisibility) => Promise<T>,
  ): Promise<T> {
    if (
      !user.companyId ||
      !ORDER_PDF_ROLES.some((role) => role === user.role) ||
      user.mustChangePassword
    ) {
      throw new ForbiddenException('Se requiere una sesión del taller autorizada');
    }
    for (const permission of orderPdfPermissions(scope)) this.permissions.assert(user, permission);
    const subscription = await this.subscriptions.getByCompanyId(user.companyId);
    if (subscription.companyId !== user.companyId)
      throw new ForbiddenException('Compañía inválida');
    const feature = ORDER_PDF_FEATURES.find((item) => subscription.features.includes(item));
    this.subscriptions.assertFeature(subscription, feature ?? ORDER_PDF_FEATURES[0]);
    if (scope !== 'order') this.subscriptions.assertFeature(subscription, 'vehicle_history');
    const includeCustomer = scope !== 'vehicle-history';
    const currentUser = { ...user, subscription };
    const access = assertOrderRead(currentUser, 'history');
    const visibility: OrderPdfVisibility = {
      planCode: subscription.planCode,
      includeCustomer,
      includeMonetaryAmounts: includeCustomer && access.service,
    };
    return this.tenant.run(currentUser, (runner, schema) => query(runner, schema, visibility));
  }
}
