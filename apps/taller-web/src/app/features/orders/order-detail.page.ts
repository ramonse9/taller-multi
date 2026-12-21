import { OrderAssigneeSelectComponent, workshopAssignment } from "./order-assignee-select.component";
import { OrderContactEditorComponent } from "./order-contact-editor.component";
import { formatCustomerPhone } from "./order-list-customer.component";
import { Client } from "../clients/client.models";
import { Vehicle } from "../vehicles/vehicle.models";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { distinctUntilChanged, finalize, map, Subject, takeUntil } from "rxjs";
import { formatShortDate } from "../../core/dates/date-format";
import { formatMileageKm } from "./mileage-format";
import { apiErrorMessage } from "../../core/http/api-error";
import { ThemeService } from "../../core/theme/theme.service";
import { AuthService } from "../../core/auth/auth.service";
import {
  ORDER_BILLING_STATUS_NAMES,
  ORDER_STATUS_NAMES,
  Order,
  OrderBillingStatus,
  OrderItem,
  OrderStatus,
} from "./order.models";
import { OrdersService } from "./orders.service";
import { OrderPrintComponent } from "./order-print.component";
import {
  OrderBillingAction,
  orderBillingAction,
} from "./order-billing-ui";

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  in_progress: ["completed", "cancelled"],
  completed: ["in_progress", "cancelled"],
  cancelled: ["in_progress"],
};

import { adminSupplies, RequestedSuppliesComponent } from "./requested-supplies.component";
import { OrderRemindersPanelComponent } from './order-reminders-panel.component';

@Component({
  selector: "app-order-detail-page",
  imports: [RequestedSuppliesComponent, OrderAssigneeSelectComponent, OrderContactEditorComponent, ReactiveFormsModule, RouterLink, OrderPrintComponent, OrderRemindersPanelComponent],
  templateUrl: "./order-detail.page.html",
  host: { class: "block min-h-screen", "[class.dark]": "theme.isDark()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrdersService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly orderChanged = new Subject<void>();
  private noticeTimer?: ReturnType<typeof setTimeout>;
  readonly theme = inject(ThemeService);
  readonly auth = inject(AuthService);
  readonly assignment = workshopAssignment(this.auth);
  readonly supplies = computed(() => adminSupplies(this.auth, this.order()?.requestedSupplies));
  readonly formatShortDate = formatShortDate;
  readonly formatCustomerPhone = formatCustomerPhone;
  updateCustomer(client: Client): void {
    this.order.update(order => order?.customer.id === client.id ? { ...order, customer: { id: client.id, displayName: client.displayName, phone: client.phone, type: client.type } } : order);
  }
  updateVehicle(vehicle: Vehicle): void {
    this.order.update(order => order?.vehicle.id === vehicle.id ? { ...order, vehicle: { ...order.vehicle, ...vehicle } } : order);
  }
  readonly formatMileageKm = formatMileageKm;
  orderId = "";
  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal("");
  readonly notice = signal("");
  readonly statusSelection = new FormControl<OrderStatus>("in_progress", {
    nonNullable: true,
  });
  readonly note = new FormControl("", {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(2000)],
  });
  readonly transitions = computed(() => {
    const order = this.order();
    return order
      ? TRANSITIONS[order.status].filter(
          (status) =>
            !(order.isPaid && status === "cancelled") &&
            (status !== "cancelled" ||
              this.auth.hasPermission("orders.cancel")),
        )
      : [];
  });
  readonly editable = computed(() => {
    const order = this.order();
    return (
      this.auth.hasPermission("orders.edit") &&
      this.auth.hasPermission("clients.view") &&
      this.auth.hasPermission("vehicles.view") &&
      this.auth.hasPermission("vehicle_catalog.view") &&
      order?.status === "in_progress" &&
      !order.isPaid
    );
  });
  readonly canManagePayment = computed(
    () =>
      this.auth.hasPermission("orders.edit") ||
      this.auth.hasPermission("orders.manage_payment"),
  );

  canViewItemCost(item: OrderItem): boolean {
    return (
      this.auth.hasPermission("catalog.view_costs") ||
      (item.productServiceId === null &&
        (this.auth.hasPermission("orders.create") ||
          this.auth.hasPermission("orders.edit")))
    );
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get("id") ?? ""),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((id) => {
        this.orderChanged.next();
        this.orderId = id;
        this.order.set(null);
        this.note.reset();
        clearTimeout(this.noticeTimer);
        this.notice.set("");
        this.load();
      });
    this.destroyRef.onDestroy(() => clearTimeout(this.noticeTimer));
  }

  load(): void {
    if (!this.orderId) return;
    this.loading.set(true);
    this.error.set("");
    this.orders
      .getOne(this.orderId)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntil(this.orderChanged),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.statusSelection.setValue(order.status, { emitEvent: false });
        },
        error: (error: unknown) =>
          this.error.set(apiErrorMessage(error, "No pudimos cargar la orden.")),
      });
  }

  readonly canAssign = computed(() => !!this.assignment() && this.auth.hasPermission("orders.edit") &&
    this.order()?.status === "in_progress" && !this.order()?.isPaid);

  setAssignee(value: string) {
    const order = this.order();
    if (!order || !this.canAssign() || this.saving() || value === (order.assignee?.id ?? "") ||
        (!value && this.assignment()?.assigneeRequired)) return;
    this.saving.set(true);
    this.error.set("");
    this.orders.update(order.id, { assigneeId: value || null }).pipe(
      finalize(() => this.saving.set(false)), takeUntil(this.orderChanged), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: updated => { this.order.set(updated); this.showNotice("Responsable actualizado."); },
      error: err => this.error.set(apiErrorMessage(err, "No pudimos actualizar el responsable.")),
    });
  }

  changeStatus(): void {
    const current = this.order();
    const status = this.statusSelection.value;
    if (!current || status === current.status || this.saving()) return;
    this.saving.set(true);
    this.error.set("");
    this.orders
      .changeStatus(this.orderId, status)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntil(this.orderChanged),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.statusSelection.setValue(order.status, { emitEvent: false });
          this.showNotice(
            `Orden actualizada a ${this.statusName(status).toLocaleLowerCase("es-MX")}.`,
          );
        },
        error: (error: unknown) => {
          this.statusSelection.setValue(current.status, { emitEvent: false });
          this.error.set(
            apiErrorMessage(error, "No pudimos cambiar el estatus."),
          );
        },
      });
  }

  addNote(): void {
    if (this.note.invalid || this.saving()) {
      this.note.markAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set("");
    this.orders
      .addNote(this.orderId, this.note.value)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntil(this.orderChanged),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (note) => {
          this.order.update((order) =>
            order ? { ...order, notes: [...order.notes, note] } : order,
          );
          this.note.setValue("");
          this.showNotice("Nota agregada.");
        },
        error: (error: unknown) =>
          this.error.set(apiErrorMessage(error, "No pudimos agregar la nota.")),
      });
  }

  changePaymentStatus(): void {
    const current = this.order();
    if (!current || current.status === "cancelled" || this.saving()) return;
    this.saving.set(true);
    this.error.set("");
    this.orders
      .changePaymentStatus(this.orderId, !current.isPaid)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntil(this.orderChanged),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.showNotice(
            order.isPaid
              ? "Orden marcada como pagada."
              : "Orden marcada como pendiente.",
          );
        },
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(error, "No pudimos cambiar el estatus de pago."),
          ),
      });
  }

  statusName(status: OrderStatus): string {
    return ORDER_STATUS_NAMES[status];
  }

  billingStatusName(status: OrderBillingStatus): string {
    return ORDER_BILLING_STATUS_NAMES[status];
  }

  canViewInvoicing(): boolean {
    return (
      this.auth.hasPermission("invoices.view") &&
      this.auth.hasFeatureReadAccess("invoicing")
    );
  }

  billingAction(order: Order): OrderBillingAction | null {
    const hasInvoiceAccess = this.canViewInvoicing();
    return orderBillingAction(order, {
      canView: hasInvoiceAccess,
      canCreate:
        hasInvoiceAccess &&
        this.auth.hasFeature("invoicing") &&
        this.auth.hasPermission("invoices.create"),
      canEdit:
        hasInvoiceAccess && this.auth.hasPermission("invoices.edit"),
    });
  }

  money(value: string | null): string {
    return value === null
      ? "Por definir"
      : new Intl.NumberFormat("es-MX", {
          style: "currency",
          currency: "MXN",
        }).format(Number(value));
  }

  quantity(value: string): string {
    return new Intl.NumberFormat("es-MX", {
      maximumFractionDigits: 3,
    }).format(Number(value));
  }

  displayItems(order: Order): OrderItem[] {
    return [...order.items].sort(
      (left, right) =>
        Number(!left.affectsOrderTotal) - Number(!right.affectsOrderTotal),
    );
  }

  isFirstInput(items: OrderItem[], index: number): boolean {
    return (
      !items[index]?.affectsOrderTotal &&
      (index === 0 || !!items[index - 1]?.affectsOrderTotal)
    );
  }

  inputCost(order: Order): string | null {
    const inputs = order.items.filter((item) => !item.affectsOrderTotal);
    if (!inputs.length) return "0.00";
    if (inputs.some((item) => item.costAmount === null)) return null;
    return inputs
      .reduce((sum, item) => sum + Number(item.costAmount), 0)
      .toFixed(2);
  }

  hasActualCosts(order: Order): boolean {
    return (
      order.inventoryAppliedAt !== null ||
      order.items.some(({ costLayers }) => costLayers.length > 0)
    );
  }

  itemCostLabel(order: Order, item: OrderItem): string {
    if (
      item.productServiceId &&
      item.tracksInventory &&
      this.hasActualCosts(order)
    ) {
      return "Costo real FIFO";
    }
    return item.productServiceId ? "Costo de referencia" : "Costo capturado";
  }

  private showNotice(message: string): void {
    clearTimeout(this.noticeTimer);
    this.notice.set(message);
    this.noticeTimer = setTimeout(() => this.notice.set(""), 3000);
  }
}
