import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { quoteIdentifier } from '../database/schema-name';
import { CompanyLogoService } from '../tenant/company-logo/company-logo.service';
import { historyTracking } from '../tenant/orders/history-tracking';
import { OrderPdfPolicyService } from './order-pdf-policy.service';
import {
  VehicleHistoryCustomersDto,
  VehicleHistoryPdfData,
  VehicleHistoryPdfOrder,
} from './vehicle-history-pdf-data';
import { readPdfWorkshop } from './pdf-workshop';

/** Both queries use the same complete set of visits, including records without a customer. */
function visitsSql(schema: string, details = false, amounts = false): string {
  const columns = details ? ', o.folio, o.external_folio, o.mileage_km, o.opened_at, o.status' : '';
  const where = 'WHERE o.vehicle_id = $1 AND ($2::uuid IS NULL OR o.customer_id = $2)';
  return `SELECT o.id, o.customer_id, 'simple' AS mode ${columns}
      ${details ? ', o.work_performed' : ''} ${amounts ? ', NULL::numeric AS total' : ''}
    FROM ${schema}.history_orders o ${where}
    UNION ALL
    SELECT o.id, o.customer_id, 'monetary' AS mode ${columns}
      ${
        details
          ? `, COALESCE((SELECT string_agg(i.description, E'\\n' ORDER BY i.position, i.id)
        FROM ${schema}.order_items i WHERE i.order_id = o.id), '') AS work_performed`
          : ''
      }
      ${amounts ? ', o.total' : ''}
    FROM ${schema}.orders o ${where}`;
}

@Injectable()
export class VehicleHistoryPdfDataService {
  constructor(
    private readonly policy: OrderPdfPolicyService,
    private readonly logos: CompanyLogoService,
  ) {}

  async getHistory(
    user: AuthenticatedUser,
    vehicleId: string,
    clientId?: string,
  ): Promise<VehicleHistoryPdfData> {
    this.validateIds(vehicleId, clientId);
    const filtered = clientId !== undefined;
    const result = await this.policy.run(
      user,
      filtered ? 'customer-history' : 'vehicle-history',
      async (runner, name, visibility) => {
        const schema = quoteIdentifier(name);
        const amounts = filtered && visibility.includeMonetaryAmounts;
        // Vehicle, customer association and all visits share one PostgreSQL statement snapshot.
        const [row] = await runner.manager.query<
          Array<{
            vehicle: VehicleHistoryPdfData['vehicle'];
            customer?: VehicleHistoryPdfData['customer'] | null;
            orders: VehicleHistoryPdfOrder[];
          }>
        >(
          `WITH visits AS (${visitsSql(schema, true, amounts)})
        SELECT json_build_object('id', v.id, 'brandName', b.name, 'modelName', m.name,
            'year', v.model_year, 'color', v.color, 'numeroSerie', v.serial_number,
            'licensePlate', v.license_plate) AS vehicle,
          ${
            filtered
              ? `(SELECT json_build_object('id', c.id, 'type', c.customer_type,
              'displayName', c.display_name, 'phone', c.phone)
            FROM ${schema}.customers c WHERE c.id = $2
              AND EXISTS (SELECT 1 FROM visits o WHERE o.customer_id = c.id)) AS customer,`
              : ''
          }
          COALESCE((SELECT json_agg(
            jsonb_build_object('id', o.id, 'mode', o.mode, 'folio', o.folio::text,
              'externalFolio', o.external_folio, 'mileageKm', o.mileage_km,
              'openedAt', o.opened_at, 'status', o.status, 'workPerformed', o.work_performed)
              ${amounts ? `|| CASE WHEN o.mode = 'monetary' THEN jsonb_build_object('total', o.total::text) ELSE '{}'::jsonb END` : ''}
            ORDER BY o.opened_at DESC, o.folio DESC, o.mode, o.id
          ) FROM visits o), '[]'::json) AS orders
        FROM ${schema}.vehicles v
        JOIN public.vehicle_brands b ON b.id = v.brand_id
        JOIN public.vehicle_models m ON m.id = v.model_id
        WHERE v.id = $1`,
          [vehicleId, clientId ?? null],
        );
        if (!row) throw new NotFoundException('Vehículo no encontrado');
        if (filtered && !row.customer)
          throw new NotFoundException('Cliente sin órdenes para este vehículo');
        const showOperationalStatus =
          visibility.planCode !== 'history' ||
          (await historyTracking(runner, user)).operationalStatusEnabled;
        return {
          workshop: await readPdfWorkshop(runner, user.companyId!),
          vehicle: row.vehicle,
          showOperationalStatus,
          ...(filtered && row.customer ? { customer: row.customer } : {}),
          totalOrders: row.orders.length,
          orders: row.orders,
        };
      },
    );
    try {
      result.workshop.logo = await this.logos.read(user);
    } catch {
      // Optional branding cannot block an otherwise authorized history.
    }
    return result;
  }

  async getCustomerSummary(
    user: AuthenticatedUser,
    vehicleId: string,
  ): Promise<VehicleHistoryCustomersDto> {
    this.validateIds(vehicleId);
    return this.policy.run(user, 'vehicle-history', async (runner, name) => {
      const schema = quoteIdentifier(name);
      const [summary] = await runner.manager.query<VehicleHistoryCustomersDto[]>(
        `WITH visits AS (${visitsSql(schema)}), customers AS (
          SELECT c.id, c.display_name, count(*)::int AS order_count
          FROM visits o LEFT JOIN ${schema}.customers c ON c.id = o.customer_id
          GROUP BY c.id, c.display_name
        )
        SELECT v.id AS "vehicleId",
          (SELECT count(*)::int FROM visits) AS "totalOrders",
          (SELECT count(*)::int FROM customers WHERE id IS NOT NULL) AS "customerCount",
          COALESCE((SELECT order_count FROM customers WHERE id IS NULL), 0) AS "ordersWithoutCustomer",
          COALESCE((SELECT json_agg(json_build_object('id', id, 'displayName', display_name,
            'orderCount', order_count) ORDER BY display_name, id) FROM customers WHERE id IS NOT NULL), '[]'::json) AS customers
        FROM ${schema}.vehicles v WHERE v.id = $1`,
        [vehicleId, null],
      );
      if (!summary) throw new NotFoundException('Vehículo no encontrado');
      return summary;
    });
  }

  private validateIds(vehicleId: string, clientId?: string): void {
    if (!isUUID(vehicleId) || (clientId !== undefined && !isUUID(clientId))) {
      throw new BadRequestException('Identificador de vehículo o cliente inválido');
    }
  }
}
