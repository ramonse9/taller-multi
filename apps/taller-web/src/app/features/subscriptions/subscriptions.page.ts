import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { finalize, forkJoin } from "rxjs";
import { apiErrorMessage } from "../../core/http/api-error";
import {
  CompanySubscription,
  OrderAssignmentOverrides,
  OrderAssignmentSettings,
  SubscriptionFeature,
  SubscriptionPlan,
  SubscriptionPlanCode,
  SubscriptionStatus,
} from "../../core/subscriptions/subscription.models";
import { SubscriptionsService } from "../../core/subscriptions/subscriptions.service";

interface SubscriptionEditor extends CompanySubscription {
  draftOrderAssignment: OrderAssignmentOverrides;
  draftPlanCode: SubscriptionPlanCode;
  draftStatus: SubscriptionStatus;
  draftHistoryTrackOperationalStatus: boolean;
  draftHistoryTrackPayment: boolean;
  saving: boolean;
  message: string;
  error: string;
}

interface DowngradeConfirmation {
  companyId: string;
  companyName: string;
  currentPlanName: string;
  targetPlanName: string;
  unavailableFeatures: SubscriptionFeature[];
  readOnlyFeatures: SubscriptionFeature[];
}

@Component({
  selector: "app-subscriptions-page",
  imports: [FormsModule],
  templateUrl: "./subscriptions.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionsPage implements OnInit {
  private readonly subscriptions = inject(SubscriptionsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly loadError = signal("");
  readonly plans = signal<SubscriptionPlan[]>([]);
  readonly companies = signal<SubscriptionEditor[]>([]);
  readonly assignmentOptions = [
    { key: "enabled", label: "Permitir asignar órdenes" },
    { key: "assigneeRequired", label: "Exigir responsable al registrar una orden" },
    { key: "workerAccessEnabled", label: "Permitir a los colaboradores ver sus órdenes asignadas y agregar observaciones internas" },
  ] as const;
  readonly downgradeConfirmation = signal<DowngradeConfirmation | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set("");
    forkJoin({
      plans: this.subscriptions.plans(),
      companies: this.subscriptions.companies(),
    })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ plans, companies }) => {
          this.plans.set(plans);
          this.companies.set(companies.map((company) => this.editor(company)));
        },
        error: (error: unknown) =>
          this.loadError.set(
            apiErrorMessage(error, "No pudimos cargar las suscripciones."),
          ),
      });
  }

  setPlan(companyId: string, planCode: SubscriptionPlanCode): void {
    if (this.companies().find(row => row.companyId === companyId)?.saving) return;
    this.updateEditor(companyId, {
      draftPlanCode: planCode,
      message: "",
      error: "",
    });
  }

  setStatus(companyId: string, status: SubscriptionStatus): void {
    if (this.companies().find(row => row.companyId === companyId)?.saving) return;
    this.updateEditor(companyId, {
      draftStatus: status,
      message: "",
      error: "",
    });
  }

  setTracking(companyId: string, field: "draftHistoryTrackOperationalStatus" | "draftHistoryTrackPayment", enabled: boolean): void {
    const company = this.companies().find(row => row.companyId === companyId);
    if (!company || company.saving || company.draftPlanCode !== "history") return;
    this.updateEditor(companyId, { [field]: enabled, message: "", error: "" });
  }

  setAssignmentOverride(
    companyId: string,
    key: keyof OrderAssignmentSettings,
    value: boolean | null,
  ): void {
    const company = this.companies().find(row => row.companyId === companyId);
    if (!company || company.saving || (key !== "enabled" && !this.assignmentPreview(company).enabled)) return;
    this.updateEditor(companyId, {
      draftOrderAssignment: { ...company.draftOrderAssignment, [key]: value },
      message: "",
      error: "",
    });
  }

  assignmentPreview(company: SubscriptionEditor): OrderAssignmentSettings {
    const defaults = this.selectedPlan(company)?.orderAssignment ?? company.orderAssignment;
    const draft = company.draftOrderAssignment;
    const enabled = draft.enabled ?? defaults.enabled;
    return {
      enabled,
      assigneeRequired: enabled && (draft.assigneeRequired ?? defaults.assigneeRequired),
      workerAccessEnabled: enabled && (draft.workerAccessEnabled ?? defaults.workerAccessEnabled),
    };
  }

  private assignmentChanges(company: SubscriptionEditor): Partial<OrderAssignmentOverrides> | undefined {
    const { enabled } = this.assignmentPreview(company);
    const changes: Partial<OrderAssignmentOverrides> = {};
    for (const { key } of this.assignmentOptions) {
      if (key !== "enabled" && !enabled) continue;
      const value = company.draftOrderAssignment[key];
      if (value !== company.orderAssignmentOverrides[key]) changes[key] = value;
    }
    return Object.keys(changes).length ? changes : undefined;
  }

  save(company: SubscriptionEditor): void {
    const current = this.companies().find(row => row.companyId === company.companyId);
    if (!current || current.saving) return;
    company = current;
    if (!this.hasChanges(company)) {
      this.updateEditor(company.companyId, {
        message: "No hay cambios pendientes.",
        error: "",
      });
      return;
    }
    if (this.isDowngrade(company)) {
      const target = this.plan(company.draftPlanCode);
      if (!target) return;
      this.downgradeConfirmation.set({
        companyId: company.companyId,
        companyName: company.companyName,
        currentPlanName: company.planName,
        targetPlanName: target.name,
        unavailableFeatures: this.unavailableFeatures(company),
        readOnlyFeatures: this.readOnlyAfterChange(company),
      });
      return;
    }
    this.persist(company);
  }

  confirmDowngrade(): void {
    const confirmation = this.downgradeConfirmation();
    if (!confirmation) return;
    const company = this.companies().find(
      ({ companyId }) => companyId === confirmation.companyId,
    );
    if (!company || company.saving) return;
    this.downgradeConfirmation.set(null);
    this.persist(company);
  }

  closeDowngradeConfirmation(): void {
    if (this.downgradeSaving()) return;
    this.downgradeConfirmation.set(null);
  }

  downgradeSaving(): boolean {
    const confirmation = this.downgradeConfirmation();
    return Boolean(
      confirmation &&
      this.companies().find(
        ({ companyId }) => companyId === confirmation.companyId,
      )?.saving,
    );
  }

  hasChanges(company: SubscriptionEditor): boolean {
    return (
      company.draftPlanCode !== company.planCode ||
      company.draftStatus !== company.status ||
      this.assignmentChanges(company) !== undefined ||
      (company.draftPlanCode === "history" && (company.draftHistoryTrackOperationalStatus !== company.historyTrackOperationalStatus || company.draftHistoryTrackPayment !== company.historyTrackPayment))
    );
  }

  selectedPlan(company: SubscriptionEditor): SubscriptionPlan | undefined {
    return this.plan(company.draftPlanCode);
  }

  unavailableFeatures(company: SubscriptionEditor): SubscriptionFeature[] {
    const targetFeatures = new Set(
      this.selectedPlan(company)?.features ?? company.features,
    );
    const targetReadOnlyFeatures = this.readOnlyAfterChange(company);
    return [
      ...new Set([...company.features, ...company.readOnlyFeatures]),
    ].filter(
      (feature) =>
        !targetFeatures.has(feature) &&
        !targetReadOnlyFeatures.includes(feature),
    );
  }

  readOnlyAfterChange(company: SubscriptionEditor): SubscriptionFeature[] {
    return company.planCode === "invoicing" &&
      company.draftPlanCode === "control"
      ? ["invoicing"]
      : (this.selectedPlan(company)?.readOnlyFeatures ?? []);
  }

  isDowngrade(company: SubscriptionEditor): boolean {
    const current = this.plan(company.planCode);
    const target = this.selectedPlan(company);
    return Boolean(current && target && target.sortOrder < current.sortOrder);
  }

  private persist(company: SubscriptionEditor): void {
    const orderAssignmentOverrides = this.assignmentChanges(company);
    this.updateEditor(company.companyId, {
      saving: true,
      message: "",
      error: "",
    });
    this.subscriptions
      .change(company.companyId, {
        planCode: company.draftPlanCode,
        status: company.draftStatus,
        ...(orderAssignmentOverrides ? { orderAssignmentOverrides } : {}),
        ...(company.draftPlanCode === "history" ? { historyTrackOperationalStatus: company.draftHistoryTrackOperationalStatus, historyTrackPayment: company.draftHistoryTrackPayment } : {}),
        reason: "Actualización desde administración de suscripciones",
      })
      .pipe(
        finalize(() => this.updateEditor(company.companyId, { saving: false })),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          const editor = this.editor(updated);
          this.updateEditor(company.companyId, {
            ...editor,
            message: "Suscripción actualizada.",
          });
        },
        error: (error: unknown) =>
          this.updateEditor(company.companyId, {
            error: apiErrorMessage(
              error,
              "No pudimos actualizar la suscripción.",
            ),
          }),
      });
  }

  featureName(feature: SubscriptionFeature): string {
    const names: Record<SubscriptionFeature, string> = {
      history_orders: "Órdenes de historial",
      dashboard: "Tablero",
      customer_history: "Clientes",
      vehicle_history: "Vehículos",
      vehicle_catalog: "Marcas y modelos",
      service_orders: "Órdenes",
      free_order_items: "Conceptos libres",
      user_management: "Usuarios y permisos",
      item_catalog: "Catálogo",
      suppliers: "Proveedores",
      purchases: "Compras",
      inventory: "Inventario",
      expenses: "Gastos",
      profitability: "Utilidad",
      invoicing: "Facturación",
    };
    return names[feature];
  }

  limit(value: number | null, suffix: string): string {
    return value === null ? `Sin límite de ${suffix}` : `${value} ${suffix}`;
  }

  statusName(status: SubscriptionStatus): string {
    return {
      active: "Activa",
      past_due: "Pago pendiente",
      suspended: "Suspendida",
      canceled: "Cancelada",
    }[status];
  }

  transitionNote(company: SubscriptionEditor): string {
    if (company.draftPlanCode === company.planCode) return "";
    if (
      company.planCode === "invoicing" &&
      company.draftPlanCode === "control"
    ) {
      return "Las simulaciones se conservarán para consulta histórica, sin permitir cambios.";
    }
    if (company.draftPlanCode === "history")
      return "Las nuevas órdenes registrarán trabajo, con estatus y pago según las opciones de seguimiento. Los trabajos anteriores seguirán disponibles para consulta sin importes.";
    if (company.planCode === "history")
      return "Las nuevas órdenes admitirán conceptos e importes. Las visitas simples se conservarán en el historial.";
    if (company.draftPlanCode === "essential") {
      return "Los datos de catálogo, compras e inventario se conservarán, pero sus módulos quedarán ocultos y bloqueados.";
    }
    if (company.draftPlanCode === "invoicing") {
      return "Se habilitará la simulación fiscal; seguirá siendo necesario completar emisor y receptor.";
    }
    return "Las capacidades de Control quedarán disponibles inmediatamente.";
  }

  private plan(code: SubscriptionPlanCode): SubscriptionPlan | undefined {
    return this.plans().find((plan) => plan.code === code);
  }

  private editor(company: CompanySubscription): SubscriptionEditor {
    return {
      ...company,
      draftOrderAssignment: company.orderAssignmentOverrides,
      draftPlanCode: company.planCode,
      draftStatus: company.status,
      draftHistoryTrackOperationalStatus: company.historyTrackOperationalStatus,
      draftHistoryTrackPayment: company.historyTrackPayment,
      saving: false,
      message: "",
      error: "",
    };
  }

  private updateEditor(
    companyId: string,
    changes: Partial<SubscriptionEditor>,
  ): void {
    this.companies.update((companies) =>
      companies.map((company) =>
        company.companyId === companyId ? { ...company, ...changes } : company,
      ),
    );
  }
}
