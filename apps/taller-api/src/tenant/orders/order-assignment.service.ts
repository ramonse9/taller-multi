import { assertOrderAssignment, canViewAdminObservations } from './order-access';
import { ChangeOrderAssigneeDto, OrderStatus } from './dto/order.dto';
import { assigneeObservationsSql } from './order-observations';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { SubscriptionsService } from '../../subscriptions/subscriptions.service';

// Existing PATCH clients send only assigneeId. Never let additional fields
// bypass the edit rules, even when a field explicitly clears a value.
export function isAssignmentChange(
  input: Partial<ChangeOrderAssigneeDto>,
): input is ChangeOrderAssigneeDto {
  if (input.assigneeId === undefined) return false;
  if (Object.entries(input).some(([key, value]) => key !== 'assigneeId' && value !== undefined))
    throw new BadRequestException('Cambia el responsable por separado de los datos de la orden');
  return true;
}

export function assigneePredicate(alias: 'o' | 'service_order', parameter: number): string {
  const value = '$' + parameter;
  return `(${value}::text IS NULL OR ${alias}.assignee_id IS NOT DISTINCT FROM NULLIF(${value}, 'unassigned')::uuid)`;
}

export function assigneeSql(schema: string, alias: 'o' | 'service_order'): string {
  return `(SELECT json_build_object('id', e.id, 'fullName', e.full_name, 'isActive', e.is_active)
      FROM ${schema}.employees e WHERE e.id = ${alias}.assignee_id) AS assignee`;
}

@Injectable()
export class OrderAssignmentService {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  async assign(
    runner: QueryRunner,
    schema: string,
    user: AuthenticatedUser,
    mode: 'simple' | 'monetary',
    id: string,
    requested: string | null,
  ): Promise<void> {
    const table = mode === 'simple' ? 'history_orders' : 'orders';
    const [order] = await runner.manager.query<
      Array<{ assignee_id: string | null; status: OrderStatus | null }>
    >(`SELECT assignee_id, status FROM ${schema}.${table} WHERE id = $1 FOR UPDATE`, [id]);
    if (!order) throw new NotFoundException('Orden no encontrada');

    const assigneeId = await this.resolve(runner, schema, user, requested, order);
    if (order.assignee_id === assigneeId) return;
    await runner.query(`UPDATE ${schema}.${table} SET assignee_id = $2 WHERE id = $1`, [
      id,
      assigneeId,
    ]);
  }

  // Creation may omit an optional assignee. Every explicit change, including
  // clearing an already empty field, requires authorization.
  async resolve(
    runner: QueryRunner,
    schema: string,
    user: AuthenticatedUser,
    requested: string | null | undefined,
    order?: { assignee_id: string | null; status: OrderStatus | null },
  ): Promise<string | null> {
    if (order && requested === undefined) return order.assignee_id;
    const settings = await this.subscriptions.orderAssignmentSettings(runner, user.companyId);
    if (order || requested != null) assertOrderAssignment(user, settings, order?.status ?? null);
    if (!settings.enabled) return null;
    if (requested == null) {
      if (settings.assigneeRequired && (!order || order.assignee_id !== null))
        throw new BadRequestException('Selecciona un responsable para la orden');
      return null;
    }
    const active = await runner.manager.query<unknown[]>(
      `SELECT id FROM ${schema}.employees WHERE id = $1 AND is_active FOR SHARE`,
      [requested],
    );
    if (!active.length)
      throw new UnprocessableEntityException('Selecciona un colaborador activo de este taller');
    return requested;
  }

  async select(
    runner: QueryRunner,
    schema: string,
    user: AuthenticatedUser,
    alias: 'o' | 'service_order',
    assigneeFilter?: string,
    listMode?: 'simple' | 'monetary' | 'mixed',
  ): Promise<string> {
    const settings = await this.subscriptions.orderAssignmentSettings(runner, user.companyId);
    if (!settings.enabled) {
      if (assigneeFilter !== undefined)
        throw new ForbiddenException('La asignación de órdenes está deshabilitada');
      return 'NULL::json AS assignee';
    }
    const assignee = assigneeSql(schema, alias);
    if (!listMode || !canViewAdminObservations(user)) return assignee;
    return `${assignee},
      ${assigneeObservationsSql(schema, alias, listMode)} AS "assigneeHasObservations",
      ${assigneeObservationsSql(schema, alias, listMode, 'count')} AS "observationCount"`;
  }
}
