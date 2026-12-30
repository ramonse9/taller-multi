import { CreateOrderObservationsDto, OrderObservationDto } from './dto/order-observation.dto';
import {
  assigneeObservationsSql,
  observationColumns,
  observationList,
  observationOrderColumn,
} from './order-observations';
import { OrderStatus } from './dto/order.dto';
import { assertObservationCapture, workerOrderScope } from './order-access';
import { Injectable, NotFoundException } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { activeWorkerEmployee } from '../../auth/worker-access';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { quoteIdentifier } from '../../database/schema-name';
import { SubscriptionsService } from '../../subscriptions/subscriptions.service';
import { TenantSessionService } from '../tenant-session.service';
import {
  WorkerOrderDetailDto,
  WorkerOrderPageDto,
  WorkerOrderQueryDto,
  WorkerOrderListItemDto,
  WorkerObservationItemDto,
  WorkerObservationSummaryDto,
} from './dto/worker-order.dto';
import { historyTracking } from './history-tracking';
import { orderSearchPattern } from './order-rules';

const vehicleName = "concat_ws(' ', b.name, m.name, v.model_year)";
const summary = `o.id, o.folio::text, ${vehicleName} AS vehicle,
  v.license_plate AS "licensePlate", v.serial_number AS "numeroSerie"`;

@Injectable()
export class WorkerOrdersService {
  constructor(
    private readonly tenants: TenantSessionService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  private async assignedOrders(runner: QueryRunner, schema: string, user: AuthenticatedUser) {
    const settings = await this.subscriptions.orderAssignmentSettings(runner, user.companyId);
    const activeId = await activeWorkerEmployee(runner.manager, user.id, user.companyId!, schema);
    const { employeeId, simple } = workerOrderScope(user, settings, activeId);
    const tenant = quoteIdentifier(schema);
    const table = simple ? 'history_orders' : 'orders';
    const from = `FROM ${tenant}.${table} o
      JOIN ${tenant}.vehicles v ON v.id = o.vehicle_id
      JOIN public.vehicle_brands b ON b.id = v.brand_id
      JOIN public.vehicle_models m ON m.id = v.model_id
      WHERE o.assignee_id = $1`;
    return { employeeId, tenant, simple, from };
  }

  list(user: AuthenticatedUser, query: WorkerOrderQueryDto): Promise<WorkerOrderPageDto> {
    return this.tenants.run(user, async (runner, schema) => {
      const { employeeId, tenant, simple, from } = await this.assignedOrders(runner, schema, user);
      const rows = await runner.manager.query<WorkerOrderListItemDto[]>(
        `SELECT ${summary},
           ${assigneeObservationsSql(tenant, 'o', simple ? 'simple' : 'monetary')} AS "hasOwnObservations",
           ${assigneeObservationsSql(tenant, 'o', simple ? 'simple' : 'monetary', 'count')} AS "observationCount"
         ${from}
         AND ($2 = '%%' OR o.folio::text ILIKE $2 ESCAPE '\\'
           OR v.license_plate ILIKE $2 ESCAPE '\\' OR ${vehicleName} ILIKE $2 ESCAPE '\\')
         ORDER BY o.opened_at DESC, o.id DESC LIMIT $3 OFFSET $4`,
        [
          employeeId,
          orderSearchPattern(query.search),
          query.limit + 1,
          (query.page - 1) * query.limit,
        ],
      );
      return { items: rows.slice(0, query.limit), hasNextPage: rows.length > query.limit };
    });
  }

  getOne(user: AuthenticatedUser, id: string): Promise<WorkerOrderDetailDto> {
    return this.tenants.run(user, async (runner, schema) => {
      const { employeeId, tenant, simple, from } = await this.assignedOrders(runner, schema, user);
      const showStatus = !simple || (await historyTracking(runner, user)).operationalStatusEnabled;
      // Hold the assignment while reading the internal observations.
      const work = simple
        ? `'simple' AS mode, o.work_performed AS "workPerformed"`
        : `'monetary' AS mode, COALESCE((
             SELECT json_agg(json_build_object(
               'kind', i.kind, 'description', i.description,
               'quantity', i.quantity::text, 'unitSymbol', i.unit_symbol
             ) ORDER BY i.position)
             FROM ${tenant}.order_items i WHERE i.order_id = o.id
           ), '[]'::json) AS items`;
      const [order] = await runner.manager.query<Omit<WorkerOrderDetailDto, 'observations'>[]>(
        `SELECT ${summary}, o.external_folio AS "externalFolio", o.opened_at AS "openedAt",
                v.color, o.mileage_km AS "mileageKm", ${showStatus ? 'o.status' : 'NULL'} AS status,
                ${work} ${from} AND o.id = $2 FOR SHARE OF o`,
        [employeeId, id],
      );
      if (!order) throw new NotFoundException('Orden no encontrada');
      const observations = await runner.manager.query<OrderObservationDto[]>(
        observationList(tenant, simple),
        [id],
      );
      return { ...order, observations };
    });
  }

  // Hold the assignment and status until the tenant transaction ends. A waiting
  // request must still match the assignee after a concurrent reassignment.
  private async lockAssignedOrder(
    runner: QueryRunner,
    schema: string,
    user: AuthenticatedUser,
    id: string,
  ) {
    const { employeeId, tenant, simple, from } = await this.assignedOrders(runner, schema, user);
    const [order] = await runner.manager.query<{ status: OrderStatus | null }[]>(
      `SELECT o.status ${from} AND o.id = $2 FOR SHARE OF o`,
      [employeeId, id],
    );
    if (!order) throw new NotFoundException('Orden no encontrada');
    return { employeeId, tenant, simple, status: order.status };
  }

  observationSummary(user: AuthenticatedUser, id: string): Promise<WorkerObservationSummaryDto> {
    return this.tenants.run(user, async (runner, schema) => {
      const { employeeId, tenant, simple } = await this.lockAssignedOrder(runner, schema, user, id);
      // Separate namesakes without exposing employee or account identifiers.
      const observations = await runner.manager.query<WorkerObservationItemDto[]>(
        `SELECT ${observationColumns},
                dense_rank() OVER (ORDER BY r.created_by_employee_id)::text AS "authorGroup",
                r.created_by_employee_id = $2 AS "isCurrent"
           FROM ${tenant}.order_observations r
          WHERE r.${observationOrderColumn(simple)} = $1 ORDER BY r.id`,
        [id, employeeId],
      );
      return { observations };
    });
  }

  addObservations(
    user: AuthenticatedUser,
    id: string,
    input: CreateOrderObservationsDto,
  ): Promise<OrderObservationDto[]> {
    return this.tenants.run(user, async (runner, schema) => {
      const { employeeId, tenant, simple, status } = await this.lockAssignedOrder(
        runner,
        schema,
        user,
        id,
      );
      assertObservationCapture(status);
      const created = await runner.manager.query<OrderObservationDto[]>(
        `WITH inserted AS (
           INSERT INTO ${tenant}.order_observations
             (${observationOrderColumn(simple)}, observation,
              created_by_user_id, created_by_employee_id, created_by_name)
           SELECT $2, items.observation, $3, e.id, e.full_name
           FROM ${tenant}.employees e
           CROSS JOIN unnest($4::text[]) WITH ORDINALITY AS items(observation, position)
           WHERE e.id = $1 AND e.is_active
           ORDER BY position
           RETURNING *
         )
         SELECT ${observationColumns} FROM inserted ORDER BY inserted.id`,
        [employeeId, id, user.id, input.items.map((item) => item.observation)],
      );
      if (!created.length) throw new NotFoundException('Orden no encontrada');
      return created;
    });
  }
}
