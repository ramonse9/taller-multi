import { assertOperationalEdit, assertOrderRead } from './order-access';
import { workshopClock } from '../workshop-clock';
import { adminObservationDetails } from './order-observations';
import {
  assigneePredicate,
  isAssignmentChange,
  OrderAssignmentService,
} from './order-assignment.service';
import { phoneSearchPattern } from '../../common/search/phone-search';
import {
  historyTracking,
  assertHistoryFilters,
  historyActions,
  canReadHistoryPayment,
} from './history-tracking';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { quoteIdentifier } from '../../database/schema-name';
import { TenantSessionService } from '../tenant-session.service';
import { OrderReminderMode } from '../order-reminders/order-reminder.model';
import { OrderRemindersService } from '../order-reminders/order-reminders.service';
import { OrderStatus } from './dto/order.dto';
import {
  CreateHistoryOrderDto,
  HistoryOrderDetailDto,
  HistoryOrderEventDto,
  HistoryOrderQueryDto,
  HistoryOrderSummaryDto,
  HistoryPaymentStatus,
  PaginatedHistoryOrdersDto,
  UpdateHistoryOrderDto,
} from './dto/history-order.dto';
import {
  assertOrderCreationFeature,
  orderSearchPattern,
  serialSearchPattern,
  orderTransitions,
  validateCustomerVehicle,
} from './order-rules';

function orderFrom(schema: string): string {
  return `FROM ${schema}.history_orders o JOIN ${schema}.customers c ON c.id=o.customer_id
    JOIN ${schema}.vehicles v ON v.id=o.vehicle_id
    JOIN public.vehicle_brands b ON b.id=v.brand_id JOIN public.vehicle_models m ON m.id=v.model_id`;
}
const orderColumns = (showPayment: boolean) => `'simple' AS mode, o.id, o.folio::text,
  o.external_folio AS "externalFolio", o.mileage_km AS "mileageKm",
  json_build_object('id', c.id, 'type', c.customer_type, 'displayName', c.display_name, 'phone', c.phone) AS customer,
  json_build_object('id', v.id, 'brandName', b.name, 'modelName', m.name, 'year', v.model_year,
    'color', v.color, 'numeroSerie', v.serial_number, 'licensePlate', v.license_plate) AS vehicle,
  o.work_performed AS "workPerformed", o.status, ${showPayment ? 'o.payment_status' : 'NULL'} AS "paymentStatus",
  o.opened_at AS "openedAt", o.closed_at AS "closedAt", o.updated_at AS "updatedAt",
  o.created_by_user_id AS "createdByUserId", o.updated_by_user_id AS "updatedByUserId"`;

@Injectable()
export class HistoryOrdersService {
  constructor(
    private readonly assignments: OrderAssignmentService,
    private readonly tenant: TenantSessionService,
    private readonly reminders: OrderRemindersService,
  ) {}

  list(user: AuthenticatedUser, query: HistoryOrderQueryDto): Promise<PaginatedHistoryOrdersDto> {
    return this.tenant.run(user, async (runner, schemaName) => {
      assertOrderRead(user, 'history');
      const settings = await historyTracking(runner, user);
      assertHistoryFilters(settings, query);
      const assigneeColumn = await this.assignments.select(
        runner,
        quoteIdentifier(schemaName),
        user,
        'o',
        query.assigneeId,
        'simple',
      );
      const from = `${orderFrom(quoteIdentifier(schemaName))}
        WHERE ($1::uuid IS NULL OR c.id=$1) AND ($2::uuid IS NULL OR v.id=$2)
          AND ($3::text IS NULL OR o.status=$3) AND ($4::text IS NULL OR o.payment_status=$4)
          AND ($5='%%' OR o.folio::text ILIKE $5 ESCAPE '\\' OR c.display_name ILIKE $5 ESCAPE '\\'
          OR ($7::text IS NOT NULL AND regexp_replace(c.phone, '[^0-9]', '', 'g') LIKE $7) OR v.license_plate ILIKE $5 ESCAPE '\\'
            OR v.serial_number ILIKE $6 ESCAPE '\\' OR b.name ILIKE $5 ESCAPE '\\' OR m.name ILIKE $5 ESCAPE '\\')
        AND ${assigneePredicate('o', 8)}`;
      const params = [
        query.customerId,
        query.vehicleId,
        query.status,
        query.paymentStatus,
        orderSearchPattern(query.search),
        serialSearchPattern(query.search ?? ''),
        phoneSearchPattern(query.search ?? ''),
        query.assigneeId ?? null,
      ];
      const counts = await runner.manager.query<Array<{ total: number }>>(
        `SELECT count(*)::int AS total ${from}`,
        params,
      );
      const total = counts[0]!.total;
      const offset = (query.page - 1) * query.limit;
      const items = await runner.manager.query<HistoryOrderSummaryDto[]>(
        `SELECT ${orderColumns(canReadHistoryPayment(user, settings))}, ${assigneeColumn} ${from} ORDER BY o.opened_at DESC, o.folio DESC LIMIT $9 OFFSET $10`,
        [...params, query.limit, offset],
      );
      return {
        page: query.page,
        limit: query.limit,
        totalItems: total,
        totalPages: Math.ceil(total / query.limit),
        hasNextPage: offset + items.length < total,
        items: items.map((order) => ({
          ...order,
          tracking: settings,
          actions: historyActions(user, settings, order.status),
        })),
      };
    });
  }

  getOne(user: AuthenticatedUser, id: string) {
    return this.tenant.run(user, async (runner, name) => {
      assertOrderRead(user, 'history');
      const order = await this.detail(runner, quoteIdentifier(name), id, user);
      order.workshopTime = (await workshopClock(runner, user.companyId!)).localTime;
      return order;
    });
  }

  create(user: AuthenticatedUser, input: CreateHistoryOrderDto) {
    return this.tenant.run(user, async (runner, name) => {
      const schema = quoteIdentifier(name);
      await assertOrderCreationFeature(runner, user.companyId, 'history_orders');
      const settings = await historyTracking(runner, user);
      await validateCustomerVehicle(runner, schema, input.customerId, input.vehicleId);
      const assigneeId = await this.assignments.resolve(runner, schema, user, input.assigneeId);
      const [order] = await runner.manager.query<Array<{ id: string }>>(
        `INSERT INTO ${schema}.history_orders(customer_id,vehicle_id,work_performed,external_folio,mileage_km,created_by_user_id,updated_by_user_id,status,payment_status,assignee_id)
         VALUES ($1,$2,$3,$4,$5,$6,$6,$7,$8,$9) RETURNING id`,
        [
          input.customerId,
          input.vehicleId,
          input.workPerformed,
          input.externalFolio ?? null,
          input.mileageKm ?? null,
          user.id,
          settings.operationalStatusEnabled ? OrderStatus.InProgress : null,
          settings.paymentEnabled ? HistoryPaymentStatus.Pending : null,
          assigneeId,
        ],
      );
      if (!order) throw new Error('No se pudo crear la orden');
      const detail = await this.recordEvent(runner, schema, order.id, user, 'created');
      if (input.reminder) {
        await this.reminders.insertInTransaction(
          runner,
          schema,
          OrderReminderMode.Simple,
          order.id,
          input.reminder,
        );
      }
      return detail;
    });
  }

  update(user: AuthenticatedUser, id: string, input: UpdateHistoryOrderDto) {
    return this.tenant.run(user, async (runner, name) => {
      const schema = quoteIdentifier(name);
      if (isAssignmentChange(input)) {
        await this.assignments.assign(runner, schema, user, 'simple', id, input.assigneeId);
        return this.detail(runner, schema, id, user);
      }
      const settings = await historyTracking(runner, user);
      const order = await this.lock(runner, schema, id);
      assertOperationalEdit(user, {
        mode: 'simple',
        status: order.status,
        operationalStatusEnabled: settings.operationalStatusEnabled,
      });
      if (
        input.customerId === undefined &&
        input.vehicleId === undefined &&
        input.workPerformed === undefined &&
        input.externalFolio === undefined &&
        input.mileageKm === undefined
      )
        throw new BadRequestException('No hay cambios para aplicar');
      const customer = input.customerId ?? order.customer_id;
      const vehicle = input.vehicleId ?? order.vehicle_id;
      await validateCustomerVehicle(runner, schema, customer, vehicle);
      await runner.query(
        `UPDATE ${schema}.history_orders SET customer_id=$2, vehicle_id=$3,
        work_performed=coalesce($4,work_performed), external_folio=$5, mileage_km=$6,
        updated_by_user_id=$7, updated_at=now() WHERE id=$1`,
        [
          id,
          customer,
          vehicle,
          input.workPerformed,
          input.externalFolio === undefined ? order.external_folio : input.externalFolio,
          input.mileageKm === undefined ? order.mileage_km : input.mileageKm,
          user.id,
        ],
      );
      return this.recordEvent(runner, schema, id, user, 'edited');
    });
  }

  changeStatus(user: AuthenticatedUser, id: string, status: OrderStatus) {
    return this.tenant.run(user, async (runner, name) => {
      const schema = quoteIdentifier(name);
      const settings = await historyTracking(runner, user);
      const current = await this.lock(runner, schema, id);
      if (!settings.operationalStatusEnabled)
        throw new BadRequestException('El seguimiento del estatus está desactivado');
      if (current.status !== null && !orderTransitions[current.status].includes(status))
        throw new BadRequestException(
          `No se puede cambiar una orden de ${current.status} a ${status}`,
        );
      await runner.query(
        `UPDATE ${schema}.history_orders SET status=$2::varchar(24),
        closed_at=CASE WHEN $2::varchar(24)='in_progress' THEN NULL ELSE now() END, updated_by_user_id=$3, updated_at=now() WHERE id=$1`,
        [id, status, user.id],
      );
      return this.recordEvent(runner, schema, id, user, 'status');
    });
  }

  changePayment(user: AuthenticatedUser, id: string, payment: HistoryPaymentStatus) {
    return this.tenant.run(user, async (runner, name) => {
      const schema = quoteIdentifier(name);
      const settings = await historyTracking(runner, user);
      const order = await this.lock(runner, schema, id);
      if (!settings.paymentEnabled)
        throw new BadRequestException('El seguimiento del pago está desactivado');
      if (order.payment_status === payment) return this.detail(runner, schema, id, user);
      await runner.query(
        `UPDATE ${schema}.history_orders SET payment_status=$2, updated_by_user_id=$3, updated_at=now() WHERE id=$1`,
        [id, payment, user.id],
      );
      return this.recordEvent(runner, schema, id, user, 'payment');
    });
  }

  private async lock(runner: QueryRunner, schema: string, id: string) {
    const [order] = await runner.manager.query<
      Array<{
        customer_id: string;
        vehicle_id: string;
        status: OrderStatus | null;
        payment_status: HistoryPaymentStatus | null;
        external_folio: string | null;
        mileage_km: number | null;
      }>
    >(
      `SELECT customer_id, vehicle_id, status, payment_status, external_folio, mileage_km FROM ${schema}.history_orders WHERE id=$1 FOR UPDATE`,
      [id],
    );
    if (!order) throw new NotFoundException('Orden de historial no encontrada');
    return order;
  }

  private async recordEvent(
    runner: QueryRunner,
    schema: string,
    id: string,
    user: AuthenticatedUser,
    event: HistoryOrderEventDto['eventType'],
  ) {
    await runner.query(
      `INSERT INTO ${schema}.history_order_events(order_id,status,payment_status,event_type,changed_by_user_id)
      SELECT id,status,payment_status,$2,$3 FROM ${schema}.history_orders WHERE id=$1`,
      [id, event, user.id],
    );
    return this.detail(runner, schema, id, user);
  }

  private async detail(
    runner: QueryRunner,
    schema: string,
    id: string,
    user: AuthenticatedUser,
  ): Promise<HistoryOrderDetailDto> {
    const settings = await historyTracking(runner, user);
    const showPayment = canReadHistoryPayment(user, settings);
    const assigneeColumn = await this.assignments.select(runner, schema, user, 'o');
    const [order] = await runner.manager.query<HistoryOrderSummaryDto[]>(
      `SELECT ${orderColumns(showPayment)}, ${assigneeColumn} ${orderFrom(schema)} WHERE o.id=$1 FOR SHARE OF o`,
      [id],
    );
    if (!order) throw new NotFoundException('Orden de historial no encontrada');
    const events = await runner.manager.query<HistoryOrderEventDto[]>(
      `SELECT event_type AS "eventType",
      status, ${showPayment ? 'payment_status' : 'NULL'} AS "paymentStatus",
      changed_by_user_id AS "changedByUserId",changed_at AS "changedAt"
      FROM ${schema}.history_order_events WHERE order_id=$1
      ${showPayment ? '' : "AND event_type <> 'payment'"} ORDER BY id`,
      [id],
    );
    return {
      ...order,
      ...(await adminObservationDetails(runner, schema, user, id, 'simple')),
      events,
      tracking: settings,
      actions: historyActions(user, settings, order.status),
    };
  }
}
