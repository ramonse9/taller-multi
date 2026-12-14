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
import { orderReminderTiming, workshopReminderDate } from './order-reminder-calendar';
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

  list(user: AuthenticatedUser, mode: OrderReminderMode, orderId: string) {
    return this.withOrder(user, mode, orderId, async (runner, table, foreignKey) => {
      const rows = await runner.manager.query<ReminderRow[]>(
        `SELECT ${REMINDER_COLUMNS} FROM ${table} WHERE ${foreignKey} = $1
         ORDER BY due_on, created_at, id`,
        [orderId],
      );
      if (!rows.length) return [];
      const today = await workshopReminderDate(runner, user.companyId!);
      return rows.map((row) => this.toResponse(row, mode, orderId, today));
    });
  }

  create(
    user: AuthenticatedUser,
    mode: OrderReminderMode,
    orderId: string,
    input: CreateOrderReminderDto,
  ) {
    return this.withOrder(user, mode, orderId, async (runner, table, foreignKey) => {
      const [row] = await runner.manager.query<ReminderRow[]>(
        `INSERT INTO ${table} (${foreignKey}, message, due_on) VALUES ($1, $2, $3::date)
         RETURNING ${REMINDER_COLUMNS}`,
        [orderId, input.message, input.dueOn],
      );
      return this.toResponse(
        row!,
        mode,
        orderId,
        await workshopReminderDate(runner, user.companyId!),
      );
    });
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
    return this.withOrder(user, mode, orderId, async (runner, table, foreignKey) => {
      const identity = [orderId, reminderId];
      const [row] = await runner.manager.query<ReminderRow[]>(
        `WITH changed AS (
           UPDATE ${table} SET ${assignments}, updated_at = now()
           WHERE ${foreignKey} = $1 AND id = $2 AND status = $3
           RETURNING ${REMINDER_COLUMNS}
         ) SELECT * FROM changed`,
        [...identity, OrderReminderStatus.Pending, ...values],
      );
      if (!row) {
        const [existing] = await runner.manager.query<unknown[]>(
          `SELECT 1 FROM ${table} WHERE ${foreignKey} = $1 AND id = $2`,
          identity,
        );
        if (!existing) throw new NotFoundException('Recordatorio no encontrado en esta orden');
        throw new ConflictException('El recordatorio ya está atendido o cancelado');
      }
      return this.toResponse(
        row,
        mode,
        orderId,
        await workshopReminderDate(runner, user.companyId!),
      );
    });
  }

  private withOrder<T>(
    user: AuthenticatedUser,
    mode: OrderReminderMode,
    orderId: string,
    work: (runner: QueryRunner, table: string, foreignKey: string) => Promise<T>,
  ): Promise<T> {
    return this.tenant.run(user, async (runner, schemaName) => {
      const schema = quoteIdentifier(schemaName);
      const { orders, foreignKey } = ORDER_SOURCE[mode];
      const [order] = await runner.manager.query<unknown[]>(
        `SELECT 1 FROM ${schema}.${orders} WHERE id = $1 FOR KEY SHARE`,
        [orderId],
      );
      if (!order) throw new NotFoundException('Orden no encontrada en la compañía');
      return work(runner, `${schema}.order_reminders`, foreignKey);
    });
  }

  private toResponse(
    row: ReminderRow,
    orderMode: OrderReminderMode,
    orderId: string,
    today: string,
  ): OrderReminderResponseDto {
    return { ...row, orderMode, orderId, timing: orderReminderTiming(row, today) };
  }
}
