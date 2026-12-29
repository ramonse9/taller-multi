import { assigneeObservationsSql, canViewAdminObservations } from './order-observations';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { PermissionsService } from '../../permissions/permissions.service';
import { SubscriptionsService } from '../../subscriptions/subscriptions.service';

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
  constructor(
    private readonly subscriptions: SubscriptionsService,
    private readonly permissions: PermissionsService,
  ) {}

  // An omitted PATCH field preserves even a historical or subsequently inactive assignee.
  async resolve(
    runner: QueryRunner,
    schema: string,
    user: AuthenticatedUser,
    requested: string | null | undefined,
    current?: string | null,
  ): Promise<string | null> {
    const creating = current === undefined;
    if (!creating && requested === undefined) return current;
    const removing = current != null && requested === null;
    const settings = await this.subscriptions.orderAssignmentSettings(runner, user.companyId);
    if (!settings.enabled) {
      if (requested != null || removing)
        throw new ForbiddenException('La asignación de órdenes está deshabilitada');
      return null;
    }
    if (requested != null || removing) this.permissions.assert(user, 'orders.edit');
    if (requested == null) {
      if (settings.assigneeRequired && (creating || removing))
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
