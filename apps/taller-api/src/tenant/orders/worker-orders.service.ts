import { Injectable, UnauthorizedException } from '@nestjs/common';
import { activeWorkerEmployee } from '../../auth/worker-access';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { quoteIdentifier } from '../../database/schema-name';
import { SubscriptionsService } from '../../subscriptions/subscriptions.service';
import { TenantSessionService } from '../tenant-session.service';
import { HistoryPageQueryDto } from './dto/history-order.dto';

@Injectable()
export class WorkerOrdersService {
  constructor(
    private readonly tenants: TenantSessionService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  list(user: AuthenticatedUser, query: HistoryPageQueryDto) {
    return this.tenants.run(user, async (runner, schema) => {
      const settings = await this.subscriptions.orderAssignmentSettings(runner, user.companyId);
      const employeeId = await activeWorkerEmployee(
        runner.manager,
        user.id,
        user.companyId!,
        schema,
      );
      if (!settings.workerAccessEnabled || !employeeId)
        throw new UnauthorizedException('Acceso de trabajador inactivo');
      const tenant = quoteIdentifier(schema);
      const table = user.subscription?.planCode === 'history' ? 'history_orders' : 'orders';
      const rows = await runner.manager.query<
        Array<{
          id: string;
          folio: string;
          vehicle: string;
          licensePlate: string | null;
        }>
      >(
        `SELECT o.id, o.folio::text, concat_ws(' ', b.name, m.name, v.model_year) AS vehicle,
                v.license_plate AS "licensePlate"
         FROM ${tenant}.${table} o
         JOIN ${tenant}.vehicles v ON v.id = o.vehicle_id
         JOIN public.vehicle_brands b ON b.id = v.brand_id
         JOIN public.vehicle_models m ON m.id = v.model_id
         WHERE o.assignee_id = $1 ORDER BY o.opened_at DESC, o.id DESC LIMIT $2 OFFSET $3`,
        [employeeId, query.limit + 1, (query.page - 1) * query.limit],
      );
      return { items: rows.slice(0, query.limit), hasNextPage: rows.length > query.limit };
    });
  }
}
