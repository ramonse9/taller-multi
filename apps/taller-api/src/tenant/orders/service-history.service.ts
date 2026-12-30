import { workshopClock } from '../workshop-clock';
import { assigneePredicate, assigneeSql, OrderAssignmentService } from './order-assignment.service';
import { phoneSearchPattern } from '../../common/search/phone-search';
import {
  historyTracking,
  assertHistoryFilters,
  historyActions,
  canReadHistoryPayment,
} from './history-tracking';
import {
  OrderObservationSummaryDto,
  AdminOrderObservationDto,
  OrderObservationDto,
} from './dto/order-observation.dto';
import {
  assertOperationalEdit,
  assertOrderRead,
  canViewAdminObservations,
  operationalEditBlock,
} from './order-access';
import { operationalWorkSql } from './order-work';
import { OrderStatus } from './dto/order.dto';
import { observationList } from './order-observations';
import { SubscriptionsService } from '../../subscriptions/subscriptions.service';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { quoteIdentifier } from '../../database/schema-name';
import { TenantSessionService } from '../tenant-session.service';
import {
  CorrectServiceVisitDto,
  HistoryOrderQueryDto,
  HistoryPageQueryDto,
  VehicleServiceHistoryDto,
  VehicleServiceVisitDto,
} from './dto/history-order.dto';
import { orderSearchPattern, serialSearchPattern } from './order-rules';

// Both branches select service data only. A downgrade also hides the old collection status.
function visitsFrom(schema: string, canReadMonetary: boolean, showSimplePayment: boolean): string {
  const monetaryPayment = canReadMonetary
    ? "CASE WHEN is_paid THEN 'paid' ELSE 'pending' END"
    : 'NULL::text';
  return `FROM (
    SELECT id, assignee_id, folio, external_folio, mileage_km, customer_id, vehicle_id, opened_at, closed_at, status, work_performed,
           ${showSimplePayment ? 'payment_status' : 'NULL::text'} AS payment_status,
           'simple' AS mode, NULL::boolean AS is_paid FROM ${schema}.history_orders
    UNION ALL
    SELECT id, assignee_id, folio, external_folio, mileage_km, customer_id, vehicle_id, opened_at, closed_at, status, work_performed_override,
           ${monetaryPayment}, 'monetary', is_paid FROM ${schema}.orders
  ) o
  JOIN ${schema}.customers c ON c.id = o.customer_id
  JOIN ${schema}.vehicles v ON v.id = o.vehicle_id
  JOIN public.vehicle_brands b ON b.id = v.brand_id
  JOIN public.vehicle_models m ON m.id = v.model_id`;
}

function serviceColumns(schema: string): string {
  return `'service_history' AS view, o.id, o.mode, o.folio::text,
    o.external_folio AS "externalFolio", o.mileage_km AS "mileageKm",
    o.opened_at AS "openedAt", o.closed_at AS "closedAt", o.status,
    json_build_object('id', c.id, 'type', c.customer_type, 'displayName', c.display_name, 'phone', c.phone) AS customer,
    json_build_object('id', v.id, 'brandName', b.name, 'modelName', m.name, 'year', v.model_year,
      'color', v.color, 'numeroSerie', v.serial_number, 'licensePlate', v.license_plate) AS vehicle,
    o.payment_status AS "paymentStatus",
    ${operationalWorkSql(schema, 'work_performed')} AS "workPerformed"`;
}

@Injectable()
export class ServiceHistoryService {
  constructor(
    private readonly assignments: OrderAssignmentService,
    private readonly tenant: TenantSessionService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  list(
    user: AuthenticatedUser,
    query: HistoryPageQueryDto & Partial<HistoryOrderQueryDto>,
    vehicleId?: string,
  ): Promise<VehicleServiceHistoryDto> {
    return this.tenant.run(user, async (runner, name) => {
      const access = assertOrderRead(user, 'history');
      const settings = await historyTracking(runner, user);
      const schema = quoteIdentifier(name);
      if (user.subscription?.planCode === 'history') assertHistoryFilters(settings, query);
      if (vehicleId) {
        const vehicles = await runner.manager.query<unknown[]>(
          `SELECT id FROM ${schema}.vehicles WHERE id = $1`,
          [vehicleId],
        );
        if (!vehicles.length) throw new NotFoundException('Vehículo no encontrado');
      }
      const from = visitsFrom(schema, access.service, canReadHistoryPayment(user, settings));
      const assigneeColumn = await this.assignments.select(
        runner,
        schema,
        user,
        'o',
        query.assigneeId,
        'mixed',
      );
      const where = `WHERE ($1::uuid IS NULL OR o.customer_id = $1)
        AND ($2::uuid IS NULL OR o.vehicle_id = $2) AND ($3::text IS NULL OR o.status = $3)
        AND ($4::text IS NULL OR o.payment_status = $4)
        AND ($5 = '%%' OR o.folio::text ILIKE $5 ESCAPE '\\' OR c.display_name ILIKE $5 ESCAPE '\\'
          OR o.external_folio ILIKE $5 ESCAPE '\\'
          OR ($7::text IS NOT NULL AND regexp_replace(c.phone, '[^0-9]', '', 'g') LIKE $7) OR v.license_plate ILIKE $5 ESCAPE '\\'
          OR v.serial_number ILIKE $6 ESCAPE '\\' OR b.name ILIKE $5 ESCAPE '\\' OR m.name ILIKE $5 ESCAPE '\\')
        AND ${assigneePredicate('o', 8)}`;
      const params = [
        query.customerId,
        vehicleId ?? query.vehicleId,
        query.status,
        query.paymentStatus,
        orderSearchPattern(query.search ?? ''),
        serialSearchPattern(query.search ?? ''),
        phoneSearchPattern(query.search ?? ''),
        query.assigneeId ?? null,
      ];
      const [count] = await runner.manager.query<Array<{ total: number }>>(
        `SELECT count(*)::int AS total ${from} ${where}`,
        params,
      );
      const total = count!.total;
      const offset = (query.page - 1) * query.limit;
      const items = await runner.manager.query<VehicleServiceVisitDto[]>(
        `SELECT ${serviceColumns(schema)}, ${assigneeColumn} ${from} ${where}
         ORDER BY o.opened_at DESC, o.folio DESC LIMIT $9 OFFSET $10`,
        [...params, query.limit, offset],
      );
      return {
        page: query.page,
        limit: query.limit,
        totalItems: total,
        totalPages: Math.ceil(total / query.limit),
        hasNextPage: offset + items.length < total,
        items: items.map((visit) =>
          visit.mode === 'simple'
            ? {
                ...visit,
                tracking: settings,
                actions: historyActions(user, settings, visit.status),
              }
            : visit,
        ),
      };
    });
  }

  correctService(
    user: AuthenticatedUser,
    id: string,
    input: CorrectServiceVisitDto,
  ): Promise<void> {
    const { externalFolio, mileageKm, workPerformed } = input;
    if (externalFolio === undefined && mileageKm === undefined && workPerformed === undefined)
      throw new BadRequestException('No hay cambios para aplicar');

    return this.tenant.run(user, async (runner, name) => {
      const schema = quoteIdentifier(name);
      const [order] = await runner.manager.query<
        Array<{
          status: OrderStatus;
          isPaid: boolean;
          externalFolio: string | null;
          mileageKm: number | null;
        }>
      >(
        `SELECT status, is_paid AS "isPaid", external_folio AS "externalFolio", mileage_km AS "mileageKm"
         FROM ${schema}.orders WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (!order) throw new NotFoundException('Orden de servicio no encontrada');
      assertOperationalEdit(user, { ...order, mode: 'monetary', view: 'service_history' });
      await runner.query(
        `UPDATE ${schema}.orders
         SET external_folio = $2, mileage_km = $3,
             work_performed_override = COALESCE($4, work_performed_override),
             updated_by_user_id = $5, updated_at = now()
         WHERE id = $1`,
        [
          id,
          externalFolio === undefined ? order.externalFolio : externalFolio,
          mileageKm === undefined ? order.mileageKm : mileageKm,
          workPerformed,
          user.id,
        ],
      );
    });
  }

  assign(
    user: AuthenticatedUser,
    mode: 'simple' | 'monetary',
    id: string,
    assigneeId: string | null,
  ): Promise<void> {
    return this.tenant.run(user, (runner, name) =>
      this.assignments.assign(runner, quoteIdentifier(name), user, mode, id, assigneeId),
    );
  }

  observations(
    user: AuthenticatedUser,
    mode: 'simple' | 'monetary',
    id: string,
  ): Promise<OrderObservationSummaryDto> {
    if (!canViewAdminObservations(user))
      throw new ForbiddenException('Acceso restringido a administradores');
    return this.tenant.run(user, async (runner, name) => {
      await this.subscriptions.assertOrderAssignmentEnabled(runner, user.companyId);
      const schema = quoteIdentifier(name);
      const simple = mode === 'simple';
      const table = simple ? 'history_orders' : 'orders';
      const [order] = await runner.manager.query<Pick<OrderObservationSummaryDto, 'assignee'>[]>(
        `SELECT ${assigneeSql(schema, 'o')}
         FROM ${schema}.${table} o WHERE o.id = $1 FOR SHARE OF o`,
        [id],
      );
      if (!order) throw new NotFoundException('Orden no encontrada');
      const observations = await runner.manager.query<AdminOrderObservationDto[]>(
        observationList(schema, simple, true),
        [id],
      );
      return { ...order, observations };
    });
  }

  getOne(user: AuthenticatedUser, id: string): Promise<VehicleServiceVisitDto> {
    return this.tenant.run(user, async (runner, name) => {
      const access = assertOrderRead(user, 'history');
      const settings = await historyTracking(runner, user);
      const schema = quoteIdentifier(name);
      const from = visitsFrom(schema, access.service, canReadHistoryPayment(user, settings));
      const assigneeColumn = await this.assignments.select(runner, schema, user, 'o');
      const [row] = await runner.manager.query<
        Array<VehicleServiceVisitDto & { isPaid: boolean | null }>
      >(
        `SELECT ${serviceColumns(schema)}, ${assigneeColumn}, o.is_paid AS "isPaid" ${from} WHERE o.id = $1`,
        [id],
      );
      if (!row) throw new NotFoundException('Orden no encontrada');
      // Never return the original payment flag in the history projection.
      const { isPaid, ...visit } = row;
      if (user.subscription?.orderAssignment.enabled && canViewAdminObservations(user)) {
        visit.observations = await runner.manager.query<OrderObservationDto[]>(
          observationList(schema, visit.mode === 'simple'),
          [visit.id],
        );
      }
      visit.workshopTime = (await workshopClock(runner, user.companyId!)).localTime;
      if (visit.mode === 'simple')
        return {
          ...visit,
          tracking: settings,
          actions: historyActions(user, settings, visit.status),
        };
      if (
        visit.status !== null &&
        isPaid !== null &&
        operationalEditBlock(user, {
          mode: 'monetary',
          view: 'service_history',
          status: visit.status,
          isPaid,
        }) === null
      ) {
        visit.actions = { edit: true, changePayment: false, allowedStatuses: [] };
      }
      return visit;
    });
  }
}
