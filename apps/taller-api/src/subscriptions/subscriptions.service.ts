import { disableWorkerAccounts } from '../auth/worker-access';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, QueryRunner } from 'typeorm';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { quoteIdentifier } from '../database/schema-name';
import { PlatformRole } from '../platform-users/entities/platform-user.entity';
import {
  ChangeSubscriptionDto,
  CompanySubscriptionResponseDto,
  SubscriptionPlanResponseDto,
} from './dto/subscription.dto';
import {
  OrderAssignmentOverrides,
  OrderAssignmentSettings,
  SUBSCRIPTION_LIMITS,
  SubscriptionFeature,
  SubscriptionLimit,
  SubscriptionPlanCode,
  SubscriptionStatus,
  SubscriptionSummary,
  WorkerLocationSettings,
} from './subscription.types';

const planOrderAssignment = `json_build_object(
  'enabled', plan.order_assignment_enabled,
  'assigneeRequired', plan.order_assignee_required,
  'workerAccessEnabled', plan.worker_order_access_enabled
) AS "orderAssignment"`;

const companyOrderAssignmentOverrides = `json_build_object(
  'enabled', subscription.order_assignment_enabled_override,
  'assigneeRequired', subscription.order_assignee_required_override,
  'workerAccessEnabled', subscription.worker_order_access_enabled_override
) AS "orderAssignmentOverrides"`;

const companyWorkerLocation = `json_build_object(
  'enabled', subscription.worker_location_restriction_enabled,
  'latitude', subscription.workshop_latitude,
  'longitude', subscription.workshop_longitude
) AS "workerLocation"`;

function effectiveOrderAssignment(
  defaults: OrderAssignmentSettings,
  overrides: OrderAssignmentOverrides,
): OrderAssignmentSettings {
  const enabled = overrides.enabled ?? defaults.enabled;
  return {
    enabled,
    assigneeRequired: enabled && (overrides.assigneeRequired ?? defaults.assigneeRequired),
    workerAccessEnabled: enabled && (overrides.workerAccessEnabled ?? defaults.workerAccessEnabled),
  };
}

interface SubscriptionRow {
  orderAssignment: OrderAssignmentSettings;
  orderAssignmentOverrides: OrderAssignmentOverrides;
  history_track_operational_status: boolean;
  history_track_payment: boolean;
  company_id: string;
  plan_code: SubscriptionPlanCode;
  plan_name: string;
  status: SubscriptionStatus;
}

interface CompanySubscriptionRow extends SubscriptionRow {
  company_name: string;
  company_login_code: string;
  workerLocation: WorkerLocationSettings;
}

interface LockedSubscription {
  workerLocation: WorkerLocationSettings;
  orderAssignmentOverrides: OrderAssignmentOverrides;
  plan_code: SubscriptionPlanCode;
  status: SubscriptionStatus;
  schema_name: string;
}

interface PlanRow {
  orderAssignment: OrderAssignmentSettings;
  code: SubscriptionPlanCode;
  name: string;
  description: string;
  sort_order: number;
}

@Injectable()
export class SubscriptionsService {
  constructor(private readonly dataSource: DataSource) {}

  async listPlans(): Promise<SubscriptionPlanResponseDto[]> {
    const plans = await this.dataSource.query<PlanRow[]>(
      `SELECT code, name, description, sort_order, ${planOrderAssignment}
       FROM public.subscription_plans plan WHERE is_active = TRUE ORDER BY sort_order`,
    );
    return Promise.all(plans.map((plan) => this.hydratePlan(plan)));
  }

  async current(user: AuthenticatedUser): Promise<SubscriptionSummary> {
    if (!user.companyId) throw new ForbiddenException('Se requiere una compañía');
    return this.getByCompanyId(user.companyId);
  }

  async getByCompanyId(companyId: string, role?: PlatformRole): Promise<SubscriptionSummary> {
    const isWorker = role === PlatformRole.Worker;
    const rows = await this.dataSource.query<Array<SubscriptionRow & { location_enabled?: boolean }>>(
      `${this.subscriptionSelect(isWorker ? 'worker' : 'company')} WHERE subscription.company_id = $1`,
      [companyId],
    );
    const row = rows[0];
    if (!row) throw new ForbiddenException('La compañía no tiene una suscripción asignada');
    const summary = await this.hydrateSubscription(row);
    if (isWorker) {
      summary.workerLocationRequired =
        summary.orderAssignment.workerAccessEnabled && row.location_enabled === true;
    }
    return summary;
  }

  async workerLocationSettings(companyId: string): Promise<WorkerLocationSettings | null> {
    const [row] = await this.dataSource.query<Array<{ workerLocation: WorkerLocationSettings }>>(
      `SELECT ${companyWorkerLocation} FROM public.company_subscriptions subscription
       WHERE subscription.company_id = $1 AND subscription.status = 'active'`,
      [companyId],
    );
    return row?.workerLocation ?? null;
  }

  async listCompanies(): Promise<CompanySubscriptionResponseDto[]> {
    const rows = await this.dataSource.query<CompanySubscriptionRow[]>(
      `${this.subscriptionSelect('platform')} ORDER BY company.name, company.id`,
    );
    return Promise.all(rows.map((row) => this.hydrateCompanySubscription(row)));
  }

  async change(
    actor: AuthenticatedUser,
    companyId: string,
    input: ChangeSubscriptionDto,
  ): Promise<CompanySubscriptionResponseDto> {
    if (actor.role !== PlatformRole.PlatformAdmin) {
      throw new ForbiddenException('Se requiere administrador de plataforma');
    }
    if (
      input.planCode !== 'history' &&
      (input.historyTrackOperationalStatus !== undefined || input.historyTrackPayment !== undefined)
    ) {
      throw new BadRequestException(
        'El seguimiento configurable solo está disponible para Historial',
      );
    }
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    await runner.startTransaction('SERIALIZABLE');
    try {
      const current = await this.lockSubscription(runner, companyId);
      const plans = (await runner.query(
        `SELECT ${planOrderAssignment} FROM public.subscription_plans plan
         WHERE code = $1 AND is_active = TRUE`,
        [input.planCode],
      )) as Array<Pick<PlanRow, 'orderAssignment'>>;
      const plan = plans[0];
      if (!plan) throw new NotFoundException('Plan no encontrado');

      const changes = input.orderAssignmentOverrides;
      const {
        enabled = current.orderAssignmentOverrides.enabled,
        assigneeRequired = current.orderAssignmentOverrides.assigneeRequired,
        workerAccessEnabled = current.orderAssignmentOverrides.workerAccessEnabled,
      } = changes ?? {};
      if (
        !(enabled ?? plan.orderAssignment.enabled) &&
        (changes?.assigneeRequired === true || changes?.workerAccessEnabled === true)
      ) {
        throw new BadRequestException(
          'Habilita la asignación de órdenes antes de exigir responsable o permitir acceso a trabajadores',
        );
      }

      const effective = effectiveOrderAssignment(plan.orderAssignment, {
        enabled,
        assigneeRequired,
        workerAccessEnabled,
      });
      const location = input.workerLocation;
      if (location?.enabled && !effective.workerAccessEnabled) {
        throw new BadRequestException(
          'Habilita el acceso de colaboradores para restringir la ubicación',
        );
      }
      const locationEnabled =
        effective.workerAccessEnabled && (location?.enabled ?? current.workerLocation.enabled);
      const latitude = location?.latitude ?? current.workerLocation.latitude;
      const longitude = location?.longitude ?? current.workerLocation.longitude;
      if (locationEnabled && (latitude === null || longitude === null)) {
        throw new BadRequestException(
          'Indica la latitud y longitud del taller para activar la restricción',
        );
      }

      await this.enableSimulationForUpgrade(runner, current, input, actor.id);

      await runner.query(
        `UPDATE public.company_subscriptions
         SET plan_code = $1, status = $2,
             history_track_operational_status = COALESCE($4, history_track_operational_status),
             history_track_payment = COALESCE($5, history_track_payment),
             order_assignment_enabled_override = $6,
             order_assignee_required_override = $7,
             worker_order_access_enabled_override = $8,
             worker_location_restriction_enabled = $9,
             workshop_latitude = $10,
             workshop_longitude = $11,
             updated_at = now()
         WHERE company_id = $3`,
        [
          input.planCode,
          input.status,
          companyId,
          input.historyTrackOperationalStatus ?? null,
          input.historyTrackPayment ?? null,
          enabled,
          assigneeRequired,
          workerAccessEnabled,
          locationEnabled,
          latitude,
          longitude,
        ],
      );
      await runner.query(
        `UPDATE public.companies
         SET is_active = $2::varchar = 'active', updated_at = now()
         WHERE id = $1`,
        [companyId, input.status],
      );
      await runner.query(
        `INSERT INTO public.company_subscription_history(
           company_id, previous_plan_code, new_plan_code, previous_status, new_status,
           reason, changed_by_user_id
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          companyId,
          current.plan_code,
          input.planCode,
          current.status,
          input.status,
          input.reason ?? null,
          actor.id,
        ],
      );
      if (!effective.workerAccessEnabled) await disableWorkerAccounts(runner, companyId);
      if (input.status !== 'active') {
        await runner.query(
          `UPDATE public.auth_refresh_tokens refresh
           SET revoked_at = COALESCE(refresh.revoked_at, now())
           WHERE refresh.session_id IN (
             SELECT session.id
             FROM public.auth_sessions session
             JOIN public.users user_account ON user_account.id = session.user_id
             WHERE user_account.company_id = $1
           )`,
          [companyId],
        );
        await runner.query(
          `UPDATE public.auth_sessions session
           SET revoked_at = COALESCE(session.revoked_at, now())
           FROM public.users user_account
           WHERE user_account.id = session.user_id
             AND user_account.company_id = $1`,
          [companyId],
        );
      }
      await runner.commitTransaction();
    } catch (error: unknown) {
      if (runner.isTransactionActive) await runner.rollbackTransaction();
      throw error;
    } finally {
      await runner.release();
    }
    const rows = await this.dataSource.query<CompanySubscriptionRow[]>(
      `${this.subscriptionSelect('platform')} WHERE subscription.company_id = $1`,
      [companyId],
    );
    const row = rows[0];
    if (!row) throw new NotFoundException('Compañía no encontrada');
    return this.hydrateCompanySubscription(row);
  }

  private async hydrateCompanySubscription(
    row: CompanySubscriptionRow,
  ): Promise<CompanySubscriptionResponseDto> {
    return {
      ...(await this.hydrateSubscription(row)),
      orderAssignmentOverrides: row.orderAssignmentOverrides,
      workerLocation: row.workerLocation,
      companyName: row.company_name,
      companyLoginCode: row.company_login_code,
    };
  }

  async orderAssignmentSettings(
    runner: QueryRunner,
    companyId: string | null,
    lock = true,
  ): Promise<OrderAssignmentSettings> {
    const [row] = await runner.manager.query<SubscriptionRow[]>(
      `${this.subscriptionSelect()} WHERE subscription.company_id = $1 AND subscription.status = 'active'
       ${lock ? 'FOR SHARE OF subscription, plan' : ''}`,
      [companyId],
    );
    if (!row) throw new ForbiddenException('Se requiere una suscripción activa');
    return effectiveOrderAssignment(row.orderAssignment, row.orderAssignmentOverrides);
  }

  async assertOrderAssignmentEnabled(runner: QueryRunner, companyId: string | null): Promise<OrderAssignmentSettings> {
    const settings = await this.orderAssignmentSettings(runner, companyId);
    if (!settings.enabled) {
      throw new ForbiddenException('La asignación de órdenes está deshabilitada para este taller');
    }
    return settings;
  }

  async assertCanCreateUser(companyId: string, runner: QueryRunner): Promise<void> {
    // Serialize all account creations and reactivations before counting active seats.
    await runner.query('SELECT id FROM public.companies WHERE id = $1 FOR UPDATE', [companyId]);
    const [plan] = await runner.manager.query<Array<{ name: string; limit_value: number | null }>>(
      `SELECT p.name, l.limit_value FROM public.company_subscriptions s
       JOIN public.subscription_plans p ON p.code = s.plan_code
       LEFT JOIN public.subscription_plan_limits l ON l.plan_code = p.code AND l.limit_code = 'max_users'
       WHERE s.company_id = $1 AND s.status = 'active'`,
      [companyId],
    );
    if (!plan) throw new ForbiddenException('La suscripción de la compañía no está disponible');
    if (plan.limit_value === null) return;
    const [count] = await runner.manager.query<Array<{ total: string }>>(
      'SELECT COUNT(*) AS total FROM public.users WHERE company_id = $1 AND is_active = TRUE',
      [companyId],
    );
    if (Number(count!.total) >= plan.limit_value) {
      throw new ConflictException(
        `El plan ${plan.name} permite hasta ${plan.limit_value} usuarios activos`,
      );
    }
  }

  assertUsable(subscription: SubscriptionSummary): void {
    if (!subscription.usable) {
      throw new ForbiddenException('La suscripción de la compañía no está disponible');
    }
  }

  assertFeature(subscription: SubscriptionSummary, feature: SubscriptionFeature): void {
    this.assertUsable(subscription);
    if (!subscription.features.includes(feature)) {
      throw new ForbiddenException(
        `La capacidad ${feature} no está incluida en el plan ${subscription.planName}`,
      );
    }
  }

  assertFeatureReadAccess(subscription: SubscriptionSummary, feature: SubscriptionFeature): void {
    this.assertUsable(subscription);
    if (
      !subscription.features.includes(feature) &&
      !subscription.readOnlyFeatures.includes(feature)
    ) {
      throw new ForbiddenException(
        `La capacidad ${feature} no está disponible para consulta en el plan ${subscription.planName}`,
      );
    }
  }

  private subscriptionSelect(scope: 'company' | 'platform' | 'worker' = 'company'): string {
    const withCompany = scope === 'platform';
    return `SELECT subscription.company_id, subscription.plan_code, plan.name AS plan_name,
             subscription.status, subscription.history_track_operational_status, subscription.history_track_payment,
             ${planOrderAssignment}, ${companyOrderAssignmentOverrides}
             ${scope === 'worker' ? ', subscription.worker_location_restriction_enabled AS location_enabled' : ''}
             ${withCompany ? `, company.name AS company_name, company.login_code AS company_login_code, ${companyWorkerLocation}` : ''}
      FROM public.company_subscriptions subscription
      JOIN public.subscription_plans plan ON plan.code = subscription.plan_code
      ${withCompany ? 'JOIN public.companies company ON company.id = subscription.company_id' : ''}`;
  }

  private async hydratePlan(plan: PlanRow): Promise<SubscriptionPlanResponseDto> {
    const [access, limits] = await Promise.all([
      this.planAccess(plan.code),
      this.limits(plan.code),
    ]);
    return {
      code: plan.code,
      name: plan.name,
      description: plan.description,
      sortOrder: plan.sort_order,
      orderAssignment: plan.orderAssignment,
      ...access,
      limits,
    };
  }

  private async hydrateSubscription(row: SubscriptionRow): Promise<SubscriptionSummary> {
    const [access, limits, historicalReadAccess] = await Promise.all([
      this.planAccess(row.plan_code),
      this.limits(row.plan_code),
      this.historicalReadAccess(row.company_id, row.plan_code),
    ]);
    return {
      companyId: row.company_id,
      orderAssignment: effectiveOrderAssignment(row.orderAssignment, row.orderAssignmentOverrides),
      historyTrackOperationalStatus: row.history_track_operational_status,
      historyTrackPayment: row.history_track_payment,
      planCode: row.plan_code,
      planName: row.plan_name,
      status: row.status,
      usable: this.isUsable(row),
      features: access.features,
      readOnlyFeatures: [...access.readOnlyFeatures, ...historicalReadAccess],
      limits,
    };
  }

  private async planAccess(
    planCode: SubscriptionPlanCode,
  ): Promise<Pick<SubscriptionSummary, 'features' | 'readOnlyFeatures'>> {
    const rows = await this.dataSource.query<
      Array<{ feature_code: SubscriptionFeature; read_only: boolean }>
    >(
      `SELECT feature_code, read_only FROM public.subscription_plan_features
       WHERE plan_code = $1 ORDER BY feature_code`,
      [planCode],
    );
    return {
      features: rows.filter((row) => !row.read_only).map((row) => row.feature_code),
      readOnlyFeatures: rows.filter((row) => row.read_only).map((row) => row.feature_code),
    };
  }

  private async limits(
    planCode: SubscriptionPlanCode,
  ): Promise<Record<SubscriptionLimit, number | null>> {
    const rows = await this.dataSource.query<
      Array<{ limit_code: SubscriptionLimit; limit_value: number | null }>
    >(
      `SELECT limit_code, limit_value FROM public.subscription_plan_limits
       WHERE plan_code = $1`,
      [planCode],
    );
    const limits = Object.fromEntries(SUBSCRIPTION_LIMITS.map((code) => [code, null])) as Record<
      SubscriptionLimit,
      number | null
    >;
    for (const row of rows) limits[row.limit_code] = row.limit_value;
    return limits;
  }

  private isUsable(row: SubscriptionRow): boolean {
    return row.status === 'active';
  }

  private async historicalReadAccess(
    companyId: string,
    currentPlan: SubscriptionPlanCode,
  ): Promise<SubscriptionFeature[]> {
    if (currentPlan !== 'control') return [];
    const rows = await this.dataSource.query<Array<{ enabled: boolean }>>(
      `SELECT EXISTS(
         SELECT 1 FROM public.company_subscription_history
         WHERE company_id = $1 AND new_plan_code = 'invoicing'
       ) AS enabled`,
      [companyId],
    );
    return rows[0]?.enabled ? ['invoicing'] : [];
  }

  private async lockSubscription(
    runner: QueryRunner,
    companyId: string,
  ): Promise<LockedSubscription> {
    const companies = (await runner.query(
      'SELECT id, schema_name FROM public.companies WHERE id = $1 FOR UPDATE',
      [companyId],
    )) as Array<{ id: string; schema_name: string }>;
    if (!companies[0]) throw new NotFoundException('Compañía no encontrada');
    const rows = (await runner.query(
      `SELECT plan_code, status, ${companyOrderAssignmentOverrides}, ${companyWorkerLocation}
       FROM public.company_subscriptions subscription
       WHERE company_id = $1 FOR UPDATE`,
      [companyId],
    )) as Array<Omit<LockedSubscription, 'schema_name'>>;
    if (!rows[0]) throw new NotFoundException('Suscripción no encontrada');
    return { ...rows[0], schema_name: companies[0].schema_name };
  }

  private async enableSimulationForUpgrade(
    runner: QueryRunner,
    current: LockedSubscription,
    input: ChangeSubscriptionDto,
    actorId: string,
  ): Promise<void> {
    const activatesInvoicing =
      input.planCode === 'invoicing' &&
      input.status === 'active' &&
      (current.plan_code !== 'invoicing' || current.status !== 'active');
    if (!activatesInvoicing) return;

    const schema = quoteIdentifier(current.schema_name);
    const settings = (await runner.query(
      `SELECT mode FROM ${schema}.invoice_settings WHERE id = 1 FOR UPDATE`,
    )) as Array<{ mode: 'disabled' | 'simulation' }>;
    if (!settings[0]) {
      throw new ConflictException(
        'La compañía requiere actualizar su schema antes de habilitar Facturación',
      );
    }
    if (settings[0].mode === 'simulation') return;
    await runner.query(
      `UPDATE ${schema}.invoice_settings
       SET mode = 'simulation', updated_by_user_id = $1, updated_at = now()
       WHERE id = 1`,
      [actorId],
    );
    await runner.query(
      `INSERT INTO ${schema}.invoice_settings_events(
         event_type, changed_fields, previous_values, new_values, actor_user_id
       ) VALUES ('mode_changed', ARRAY['mode']::varchar[], $1, $2, $3)`,
      [{ mode: 'disabled' }, { mode: 'simulation' }, actorId],
    );
  }
}
