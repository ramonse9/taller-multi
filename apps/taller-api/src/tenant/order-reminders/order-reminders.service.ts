import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { quoteIdentifier } from '../../database/schema-name';
import { TenantSessionService } from '../tenant-session.service';
import {
  CreateOrderReminderDto,
  OrderReminderResponseDto,
  ResolveOrderReminderDto,
  UpdateOrderReminderDto,
} from './dto/order-reminder.dto';
import {
  OrderReminderNotificationsDto,
  ReminderNotificationDto,
} from './dto/order-reminder-notifications.dto';
import {
  OrderReminderCalendar,
  orderReminderTiming,
  pendingReminderTiming,
  workshopReminderCalendar,
} from './order-reminder-calendar';
import { OrderReminder, OrderReminderMode, OrderReminderStatus } from './order-reminder.model';

const ORDER_SOURCE = {
  [OrderReminderMode.Monetary]: { orders: 'orders', foreignKey: 'service_order_id' },
  [OrderReminderMode.Simple]: { orders: 'history_orders', foreignKey: 'history_order_id' },
} as const;

const REMINDER_COLUMNS = `id, message, to_char(due_on, 'YYYY-MM-DD') AS "dueOn", status,
  created_at AS "createdAt", updated_at AS "updatedAt"`;

type ReminderRow = Omit<OrderReminder, 'orderId' | 'orderMode'>;

@Injectable()
export class OrderRemindersService {
  constructor(private readonly tenant: TenantSessionService) {}

  notifications(user: AuthenticatedUser): Promise<OrderReminderNotificationsDto> {
    return this.tenant.run(user, async (runner, schemaName) => {
      const schema = quoteIdentifier(schemaName);
      const calendar = await workshopReminderCalendar(runner, user.companyId!);
      const reminders = await runner.manager.query<ReminderNotificationDto[]>(
        `SELECT r.id, r.message, to_char(r.due_on, 'YYYY-MM-DD') AS "dueOn",
           json_build_object(
             'id', COALESCE(service.id, history.id),
             'mode', CASE WHEN service.id IS NOT NULL THEN $2::text ELSE $3::text END,
             'folio', COALESCE(service.folio, history.folio)::text,
             'externalFolio', COALESCE(service.external_folio, history.external_folio)
           ) AS "order",
           json_build_object('id', c.id, 'displayName', c.display_name) AS customer,
           json_build_object('id', v.id, 'brandName', b.name, 'modelName', m.name,
             'year', v.model_year, 'licensePlate', v.license_plate) AS vehicle
         FROM ${schema}.order_reminders r
         LEFT JOIN ${schema}.orders service ON service.id = r.service_order_id
         LEFT JOIN ${schema}.history_orders history ON history.id = r.history_order_id
         JOIN ${schema}.customers c ON c.id = COALESCE(service.customer_id, history.customer_id)
         JOIN ${schema}.vehicles v ON v.id = COALESCE(service.vehicle_id, history.vehicle_id)
         JOIN public.vehicle_brands b ON b.id = v.brand_id
         JOIN public.vehicle_models m ON m.id = v.model_id
         WHERE r.status = $1
         ORDER BY r.due_on, r.created_at, r.id`,
        [OrderReminderStatus.Pending, OrderReminderMode.Monetary, OrderReminderMode.Simple],
      );
      const notifications: OrderReminderNotificationsDto = {
        ...calendar,
        dueCount: 0,
        today: [],
        overdue: [],
        pending: [],
        upcoming: [],
      };
      for (const reminder of reminders) {
        notifications[pendingReminderTiming(reminder.dueOn, calendar)].push(reminder);
      }
      notifications.dueCount = notifications.today.length + notifications.overdue.length;
      return notifications;
    });
  }

  list(user: AuthenticatedUser, mode: OrderReminderMode, orderId: string) {
    return this.withOrder(user, mode, orderId, async (runner, schema, foreignKey) => {
      const rows = await runner.manager.query<ReminderRow[]>(
        `SELECT ${REMINDER_COLUMNS} FROM ${schema}.order_reminders WHERE ${foreignKey} = $1
         ORDER BY due_on, created_at, id`,
        [orderId],
      );
      if (!rows.length) return [];
      const calendar = await workshopReminderCalendar(runner, user.companyId!);
      return rows.map((row) => this.toResponse(row, mode, orderId, calendar));
    });
  }

  create(
    user: AuthenticatedUser,
    mode: OrderReminderMode,
    orderId: string,
    input: CreateOrderReminderDto,
  ) {
    return this.withOrder(user, mode, orderId, async (runner, schema) => {
      const row = await this.insertInTransaction(runner, schema, mode, orderId, input);
      return this.toResponse(
        row,
        mode,
        orderId,
        await workshopReminderCalendar(runner, user.companyId!),
      );
    });
  }

  /** Reuses the caller's tenant transaction, including when the order is created. */
  async insertInTransaction(
    runner: QueryRunner,
    schema: string,
    mode: OrderReminderMode,
    orderId: string,
    input: CreateOrderReminderDto,
  ): Promise<ReminderRow> {
    const { foreignKey } = ORDER_SOURCE[mode];
    const [row] = await runner.manager.query<ReminderRow[]>(
      `INSERT INTO ${schema}.order_reminders (${foreignKey}, message, due_on) VALUES ($1, $2, $3::date)
       RETURNING ${REMINDER_COLUMNS}`,
      [orderId, input.message, input.dueOn],
    );
    if (!row) throw new Error('No se pudo crear el recordatorio');
    return row;
  }

  update(
    user: AuthenticatedUser,
    mode: OrderReminderMode,
    orderId: string,
    reminderId: string,
    input: UpdateOrderReminderDto,
  ) {
    if (input.message === undefined && input.dueOn === undefined) {
      throw new BadRequestException('Indica el mensaje o la fecha del recordatorio');
    }
    return this.changePending(
      user,
      mode,
      orderId,
      reminderId,
      'message = COALESCE($4, message), due_on = COALESCE($5::date, due_on)',
      [input.message ?? null, input.dueOn ?? null],
    );
  }

  resolve(
    user: AuthenticatedUser,
    mode: OrderReminderMode,
    orderId: string,
    reminderId: string,
    input: ResolveOrderReminderDto,
  ) {
    return this.changePending(user, mode, orderId, reminderId, 'status = $4', [input.status]);
  }

  private changePending(
    user: AuthenticatedUser,
    mode: OrderReminderMode,
    orderId: string,
    reminderId: string,
    assignments: string,
    values: Array<string | null>,
  ) {
    return this.withOrder(user, mode, orderId, async (runner, schema, foreignKey) => {
      const identity = [orderId, reminderId];
      const [row] = await runner.manager.query<ReminderRow[]>(
        `WITH changed AS (
           UPDATE ${schema}.order_reminders SET ${assignments}, updated_at = now()
           WHERE ${foreignKey} = $1 AND id = $2 AND status = $3
           RETURNING ${REMINDER_COLUMNS}
         ) SELECT * FROM changed`,
        [...identity, OrderReminderStatus.Pending, ...values],
      );
      if (!row) {
        const [existing] = await runner.manager.query<unknown[]>(
          `SELECT 1 FROM ${schema}.order_reminders WHERE ${foreignKey} = $1 AND id = $2`,
          identity,
        );
        if (!existing) throw new NotFoundException('Recordatorio no encontrado en esta orden');
        throw new ConflictException('El recordatorio ya está atendido o cancelado');
      }
      return this.toResponse(
        row,
        mode,
        orderId,
        await workshopReminderCalendar(runner, user.companyId!),
      );
    });
  }

  private withOrder<T>(
    user: AuthenticatedUser,
    mode: OrderReminderMode,
    orderId: string,
    work: (runner: QueryRunner, schema: string, foreignKey: string) => Promise<T>,
  ): Promise<T> {
    return this.tenant.run(user, async (runner, schemaName) => {
      const schema = quoteIdentifier(schemaName);
      const { orders, foreignKey } = ORDER_SOURCE[mode];
      const [order] = await runner.manager.query<unknown[]>(
        `SELECT 1 FROM ${schema}.${orders} WHERE id = $1 FOR KEY SHARE`,
        [orderId],
      );
      if (!order) throw new NotFoundException('Orden no encontrada en la compañía');
      return work(runner, schema, foreignKey);
    });
  }

  private toResponse(
    row: ReminderRow,
    orderMode: OrderReminderMode,
    orderId: string,
    calendar: OrderReminderCalendar,
  ): OrderReminderResponseDto {
    return { ...row, orderMode, orderId, timing: orderReminderTiming(row, calendar) };
  }
}
