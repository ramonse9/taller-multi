import { tenantLoginName } from '../../database/login-name';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { disableWorkerAccounts } from '../../auth/worker-access';
import { QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../../common/types/authenticated-user';
import { quoteIdentifier } from '../../database/schema-name';
import { PasswordResetService } from '../../platform-users/password-reset.service';
import { SubscriptionsService } from '../../subscriptions/subscriptions.service';
import { TenantSessionService } from '../tenant-session.service';
import {
  CollaboratorResponseDto,
  CollaboratorDirectoryDto,
  CreateWorkerAccountDto,
  WorkerAccountStatusDto,
  WorkerAccountDto,
  CreateCollaboratorDto,
  UpdateCollaboratorDto,
} from './dto/collaborator.dto';

const columns = 'id, full_name AS "fullName", is_active AS "isActive"';

@Injectable()
export class CollaboratorsService {
  constructor(
    private readonly tenants: TenantSessionService,
    private readonly subscriptions: SubscriptionsService,
    private readonly passwordResets: PasswordResetService,
  ) {}

  private run<T>(
    user: AuthenticatedUser,
    work: (runner: QueryRunner, table: string, workerAccess: boolean) => Promise<T>,
    companyLock: 'share' | 'update' = 'share',
  ) {
    return this.tenants.run(
      user,
      async (runner, schema) => {
        const settings = await this.subscriptions.assertOrderAssignmentEnabled(
          runner,
          user.companyId,
        );
        return work(runner, `${quoteIdentifier(schema)}.employees`, settings.workerAccessEnabled);
      },
      companyLock,
    );
  }

  list(user: AuthenticatedUser, includeAccounts = false) {
    return this.run(user, async (runner, table, workerAccess) => {
      const rows = await runner.manager.query<CollaboratorDirectoryDto[]>(
        `SELECT ${columns} FROM ${table} ORDER BY is_active DESC, lower(full_name), employee_number`,
      );
      if (!includeAccounts || !workerAccess) return rows;
      const accounts = await runner.manager.query<
        Array<{ worker_employee_id: string; username: string; is_active: boolean }>
      >(
        `SELECT worker_employee_id, username, is_active FROM public.users
         WHERE company_id = $1 AND role = 'worker'`,
        [user.companyId],
      );
      const byEmployee = new Map(accounts.map((account) => [account.worker_employee_id, account]));
      for (const row of rows) {
        const account = byEmployee.get(row.id);
        if (account)
          row.account = {
            loginName: tenantLoginName(account.username, user.companyLoginCode!),
            isActive: account.is_active,
          };
      }
      return rows;
    });
  }

  async resetPassword(user: AuthenticatedUser, id: string, password: string): Promise<void> {
    if (!user.companyId || !user.subscription?.orderAssignment.workerAccessEnabled)
      throw new ForbiddenException('Acceso de trabajadores deshabilitado');
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    return this.run(user, async (runner, table, workerAccess) => {
      if (!workerAccess) throw new ForbiddenException('Acceso de trabajadores deshabilitado');
      const [employee] = await runner.manager.query<Array<{ is_active: boolean }>>(
        `SELECT is_active FROM ${table} WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (!employee) throw new NotFoundException('Colaborador no encontrado');
      if (!employee.is_active) throw new ConflictException('Activa primero al colaborador');
      await this.passwordResets.resetForWorker(runner, user, id, passwordHash);
    });
  }

  async account(
    user: AuthenticatedUser,
    id: string,
    input: CreateWorkerAccountDto | WorkerAccountStatusDto,
  ): Promise<WorkerAccountDto> {
    const companyId = user.companyId;
    if (!companyId || !user.subscription?.orderAssignment.workerAccessEnabled)
      throw new ForbiddenException('Acceso de trabajadores deshabilitado');
    const passwordHash =
      'password' in input ? await argon2.hash(input.password, { type: argon2.argon2id }) : null;
    return this.tenants.run(
      user,
      async (runner, schema) => {
        const settings = await this.subscriptions.orderAssignmentSettings(runner, companyId);
        if (!settings.workerAccessEnabled)
          throw new ForbiddenException('Acceso de trabajadores deshabilitado');
        const [employee] = await runner.manager.query<CollaboratorResponseDto[]>(
          `SELECT ${columns} FROM ${quoteIdentifier(schema)}.employees WHERE id = $1 FOR UPDATE`,
          [id],
        );
        if (!employee) throw new NotFoundException('Colaborador no encontrado');
        const [existing] = await runner.manager.query<
          Array<{ username: string; is_active: boolean }>
        >(
          `SELECT username, is_active FROM public.users
         WHERE company_id = $1 AND worker_employee_id = $2 FOR UPDATE`,
          [companyId, id],
        );
        const isActive = 'isActive' in input ? input.isActive : true;
        if (isActive && !employee.isActive)
          throw new ConflictException('Activa primero al colaborador');
        if ('username' in input) {
          if (existing) throw new ConflictException('El colaborador ya tiene cuenta');
          await this.subscriptions.assertCanCreateUser(companyId, runner);
          const rows = await runner.manager.query<unknown[]>(
            `INSERT INTO public.users(username, password_hash, full_name, role, company_id,
             worker_employee_id, must_change_password, timezone_code)
           SELECT $1, $2, left($3, 150), 'worker', $4, $5, true, timezone_code
           FROM public.users WHERE id = $6 AND company_id = $4
           ON CONFLICT (company_id, username) DO NOTHING RETURNING id`,
            [input.username, passwordHash, employee.fullName, companyId, id, user.id],
          );
          if (!rows.length) throw new ConflictException('El nombre de usuario ya está registrado');
          return { loginName: tenantLoginName(input.username, user.companyLoginCode!), isActive };
        }
        if (!existing) throw new NotFoundException('Cuenta no encontrada');
        if (!isActive) {
          await disableWorkerAccounts(runner, companyId, id);
        } else if (!existing.is_active) {
          await this.subscriptions.assertCanCreateUser(companyId, runner);
          await runner.query(
            `UPDATE public.users SET is_active = true, updated_at = now()
           WHERE company_id = $1 AND worker_employee_id = $2`,
            [companyId, id],
          );
        }
        return { loginName: tenantLoginName(existing.username, user.companyLoginCode!), isActive };
      },
      'update',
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
    return this.run(
      user,
      async (runner, table) => {
        if (input.fullName === undefined && input.isActive === undefined) {
          throw new BadRequestException('Indica el nombre o el estado del colaborador');
        }
        const [rows] = await runner.manager.query<[CollaboratorResponseDto[], number]>(
          `UPDATE ${table} SET full_name = COALESCE($2, full_name), is_active = COALESCE($3, is_active),
           updated_at = now() WHERE id = $1 RETURNING ${columns}`,
          [id, input.fullName ?? null, input.isActive ?? null],
        );
        if (!rows[0]) throw new NotFoundException('Colaborador no encontrado');
        if (input.fullName !== undefined) {
          await runner.query(
            `UPDATE public.users SET full_name = left($1, 150), updated_at = now()
           WHERE company_id = $2 AND worker_employee_id = $3`,
            [input.fullName, user.companyId, id],
          );
        }
        if (input.isActive === false) await disableWorkerAccounts(runner, user.companyId!, id);
        return rows[0];
      },
      input.isActive === false ? 'update' : 'share',
    );
  }
}
