import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { quoteIdentifier } from '../database/schema-name';
import { CompanyLogoService } from '../tenant/company-logo/company-logo.service';
import { OrderPdfPolicyService } from './order-pdf-policy.service';
import { OrderPdfData, OrderPdfMode } from './order-pdf-data';

@Injectable()
export class OrderPdfDataService {
  constructor(
    private readonly policy: OrderPdfPolicyService,
    private readonly logos: CompanyLogoService,
  ) {}

  /** Mode identifies the original table, including simple orders retained after an upgrade. */
  async getOne(user: AuthenticatedUser, id: string, mode: OrderPdfMode): Promise<OrderPdfData> {
    if (!isUUID(id) || (mode !== 'simple' && mode !== 'monetary')) {
      throw new BadRequestException('Identificador o modalidad de orden inválidos');
    }
    const result = await this.policy.run(user, 'order', async (runner, schemaName, visibility) => {
      const schema = quoteIdentifier(schemaName);
      const monetary = mode === 'monetary' && visibility.includeMonetaryAmounts;
      const table = mode === 'simple' ? 'history_orders' : 'orders';
      // Explicit projection prevents private fields from entering the PDF payload.
      const itemFields = monetary
        ? `,
        'quantity', i.quantity::text, 'unitName', i.unit_name, 'unitSymbol', i.unit_symbol,
        'affectsOrderTotal', i.affects_order_total, 'unitPrice', i.unit_price::text,
        'amount', i.total::text`
        : '';
      const items =
        mode === 'simple'
          ? "'[]'::json"
          : `(
        SELECT COALESCE(json_agg(json_build_object(
          'description', i.description, 'kind', i.kind ${itemFields}
        ) ORDER BY i.position, i.id), '[]'::json)
        FROM ${schema}.order_items i WHERE i.order_id = o.id
      )`;
      const work =
        mode === 'simple'
          ? 'o.work_performed'
          : `COALESCE((
        SELECT string_agg(i.description, E'\\n' ORDER BY i.position, i.id)
        FROM ${schema}.order_items i WHERE i.order_id = o.id
      ), '')`;
      const [row] = await runner.manager.query<
        Array<OrderPdfData['order'] & { workshopName: string }>
      >(
        `SELECT o.id, o.folio::text, o.external_folio AS "externalFolio",
          o.mileage_km AS "mileageKm", o.opened_at AS "openedAt", o.status,
          company.name AS "workshopName",
          CASE WHEN c.id IS NULL THEN NULL ELSE json_build_object(
            'id', c.id, 'type', c.customer_type, 'displayName', c.display_name, 'phone', c.phone
          ) END AS customer,
          json_build_object('id', v.id, 'brandName', b.name, 'modelName', m.name,
            'year', v.model_year, 'color', v.color, 'numeroSerie', v.serial_number,
            'licensePlate', v.license_plate) AS vehicle,
          ${work} AS "workPerformed", ${items} AS items
          ${monetary ? ', o.subtotal::text, o.total::text' : ''}
        FROM ${schema}.${table} o
        LEFT JOIN ${schema}.customers c ON c.id = o.customer_id
        JOIN ${schema}.vehicles v ON v.id = o.vehicle_id
        JOIN public.vehicle_brands b ON b.id = v.brand_id
        JOIN public.vehicle_models m ON m.id = v.model_id
        JOIN public.companies company ON company.id = $2
        WHERE o.id = $1`,
        [id, user.companyId],
      );
      if (!row) throw new NotFoundException('Orden no encontrada');
      const { workshopName, ...order } = row;
      return {
        workshop: { name: workshopName, logo: null as Buffer | null },
        order: { ...order, mode },
      };
    });
    try {
      result.workshop.logo = await this.logos.read(user);
    } catch {
      // The optional logo never prevents access to an otherwise authorized order.
    }
    return result;
  }
}
