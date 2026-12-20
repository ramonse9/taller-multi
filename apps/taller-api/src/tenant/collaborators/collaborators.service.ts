import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { quoteIdentifier } from '../../database/schema-name';
import { SubscriptionsService } from '../../subscriptions/subscriptions.service';
import { TenantSessionService } from '../tenant-session.service';
import {
  CollaboratorResponseDto,
  CreateCollaboratorDto,
  UpdateCollaboratorDto,
} from './dto/collaborator.dto';

const columns = 'id, full_name AS "fullName", is_active AS "isActive"';

@Injectable()
export class CollaboratorsService {
  constructor(
    private readonly tenants: TenantSessionService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  private run<T>(
    user: AuthenticatedUser,
    work: (runner: QueryRunner, table: string) => Promise<T>,
  ) {
    return this.tenants.run(user, async (runner, schema) => {
      await this.subscriptions.assertOrderAssignmentEnabled(runner, user.companyId);
      return work(runner, `${quoteIdentifier(schema)}.employees`);
    });
  }

  list(user: AuthenticatedUser) {
    return this.run(user, (runner, table) =>
      runner.manager.query<CollaboratorResponseDto[]>(
        `SELECT ${columns} FROM ${table} ORDER BY is_active DESC, lower(full_name), employee_number`,
      ),
    );
  }

  create(user: AuthenticatedUser, input: CreateCollaboratorDto) {
    return this.run(user, async (runner, table) => {
      const rows = await runner.manager.query<CollaboratorResponseDto[]>(
        `INSERT INTO ${table} (full_name, created_by_user_id) VALUES ($1, $2) RETURNING ${columns}`,
        [input.fullName, user.id],
      );
      return rows[0]!;
    });
  }

  update(user: AuthenticatedUser, id: string, input: UpdateCollaboratorDto) {
    return this.run(user, async (runner, table) => {
      if (input.fullName === undefined && input.isActive === undefined) {
        throw new BadRequestException('Indica el nombre o el estado del colaborador');
      }
      const [rows] = await runner.manager.query<[CollaboratorResponseDto[], number]>(
        `UPDATE ${table} SET full_name = COALESCE($2, full_name), is_active = COALESCE($3, is_active),
           updated_at = now() WHERE id = $1 RETURNING ${columns}`,
        [id, input.fullName ?? null, input.isActive ?? null],
      );
      if (!rows[0]) throw new NotFoundException('Colaborador no encontrado');
      return rows[0];
    });
  }
}
