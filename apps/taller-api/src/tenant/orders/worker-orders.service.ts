import { RequestSuppliesDto, RequestedSupplyDto } from './dto/requested-supply.dto';
import { assigneeSuppliesSql, supplyColumns, supplyList, supplyOrderColumn } from './order-supply-requests';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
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
  WorkerSupplyItemDto,
  WorkerSupplySummaryDto,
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
    const employeeId = await activeWorkerEmployee(runner.manager, user.id, user.companyId!, schema);
    if (!settings.workerAccessEnabled || !employeeId)
      throw new UnauthorizedException('Acceso de trabajador inactivo');

    const tenant = quoteIdentifier(schema);
    const simple = user.subscription?.planCode === 'history';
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
           ${assigneeSuppliesSql(tenant, 'o', simple ? 'simple' : 'monetary')} AS "hasOwnSupplyRequests",
           ${assigneeSuppliesSql(tenant, 'o', simple ? 'simple' : 'monetary', 'count')} AS "supplyRequestCount"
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
      // Hold the assignment while reading the internal supply list.
      const work = simple
        ? `'simple' AS mode, o.work_performed AS "workPerformed"`
        : `'monetary' AS mode, COALESCE((
             SELECT json_agg(json_build_object(
               'kind', i.kind, 'description', i.description,
               'quantity', i.quantity::text, 'unitSymbol', i.unit_symbol
             ) ORDER BY i.position)
             FROM ${tenant}.order_items i WHERE i.order_id = o.id
           ), '[]'::json) AS items`;
      const [order] = await runner.manager.query<Omit<WorkerOrderDetailDto, 'requestedSupplies'>[]>(
        `SELECT ${summary}, o.external_folio AS "externalFolio", o.opened_at AS "openedAt",
                v.color, o.mileage_km AS "mileageKm", ${showStatus ? 'o.status' : 'NULL'} AS status,
                ${work} ${from} AND o.id = $2 FOR SHARE OF o`,
        [employeeId, id],
      );
      if (!order) throw new NotFoundException('Orden no encontrada');
      const requestedSupplies = await runner.manager.query<RequestedSupplyDto[]>(
        supplyList(tenant, simple),
        [id],
      );
      return { ...order, requestedSupplies };
    });
  }

  supplySummary(user: AuthenticatedUser, id: string): Promise<WorkerSupplySummaryDto> {
    return this.tenants.run(user, async (runner, schema) => {
      const { employeeId, tenant, simple, from } = await this.assignedOrders(runner, schema, user);
      const [order] = await runner.manager.query<{ id: string }[]>(
        `SELECT o.id ${from} AND o.id = $2 FOR SHARE OF o`,
        [employeeId, id],
      );
      if (!order) throw new NotFoundException('Orden no encontrada');

      // Separate namesakes without exposing employee or account identifiers.
      const requestedSupplies = await runner.manager.query<WorkerSupplyItemDto[]>(
        `SELECT ${supplyColumns},
                dense_rank() OVER (ORDER BY r.created_by_employee_id)::text AS "authorGroup",
                r.created_by_employee_id = $2 AS "isCurrent"
           FROM ${tenant}.order_supply_requests r
          WHERE r.${supplyOrderColumn(simple)} = $1 ORDER BY r.id`,
        [id, employeeId],
      );
      return { requestedSupplies };
    });
  }

  requestSupplies(
    user: AuthenticatedUser,
    id: string,
    input: RequestSuppliesDto,
  ): Promise<RequestedSupplyDto[]> {
    return this.tenants.run(user, async (runner, schema) => {
      const { employeeId, tenant, simple, from } = await this.assignedOrders(runner, schema, user);
      // Serialize against reassignment. A worker waiting on a changed order must
      // still match the assignee predicate before any of the batch is inserted.
      const created = await runner.manager.query<RequestedSupplyDto[]>(
        `WITH assigned AS (
           SELECT o.id ${from} AND o.id = $2 FOR SHARE OF o
         ), inserted AS (
           INSERT INTO ${tenant}.order_supply_requests
             (${supplyOrderColumn(simple)}, description, quantity, unit,
              created_by_user_id, created_by_employee_id, created_by_name)
           SELECT a.id, item->>'description', (item->>'quantity')::numeric, item->>'unit',
                  $3, e.id, e.full_name
           FROM assigned a
           JOIN ${tenant}.employees e ON e.id = $1
           CROSS JOIN jsonb_array_elements($4::jsonb) WITH ORDINALITY AS items(item, position)
           ORDER BY position
           RETURNING *
         )
         SELECT ${supplyColumns} FROM inserted ORDER BY inserted.id`,
        [employeeId, id, user.id, JSON.stringify(input.items)],
      );
      if (!created.length) throw new NotFoundException('Orden no encontrada');
      return created;
    });
  }
}
