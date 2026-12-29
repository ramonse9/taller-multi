import { OrderRefreshComponent } from "./order-refresh.component";
import { OrderAssigneeSelectComponent, workshopAssignment } from "./order-assignee-select.component";
import { OrderContactEditorComponent } from "./order-contact-editor.component";
import { formatCustomerPhone } from "./order-list-customer.component";
import { Client } from "../clients/client.models";
import { Vehicle } from "../vehicles/vehicle.models";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  signal,
  ViewChild,
} from "@angular/core";
import { formatShortDate } from "../../core/dates/date-format";
import { formatMileageKm } from "./mileage-format";
import { RouterLink } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Observable, takeUntil } from "rxjs";
import { apiErrorMessage } from "../../core/http/api-error";
import {
  HistoryOrder,
  ServiceVisit,
  HISTORY_PAYMENT_NAMES,
  ORDER_STATUS_NAMES,
  HistoryPaymentStatus,
  OrderStatus,
} from "./order.models";
import { OrderDetailBase } from "./order-detail-base";
import { OrderPrintComponent } from "./order-print.component";
import { OrderIntakeFieldsComponent, OrderIntakeForm } from "./order-intake-fields.component";
import { validHistoryWork } from "./history-work";

import { adminObservations, OrderObservationsComponent } from "./order-observations.component";
import { OrderRemindersPanelComponent } from './order-reminders-panel.component';

@Component({
  imports: [OrderRefreshComponent, OrderObservationsComponent, OrderAssigneeSelectComponent, OrderContactEditorComponent, RouterLink, OrderIntakeFieldsComponent, OrderPrintComponent, OrderRemindersPanelComponent],
  templateUrl: "./history-order-detail.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryOrderDetailPage extends OrderDetailBase<HistoryOrder | ServiceVisit> {
  @ViewChild("cancelDialog") private cancelDialog?: ElementRef<HTMLDialogElement>;
  readonly confirmingCancellation = signal(false);
  readonly assignment = workshopAssignment(this.auth);
  readonly observations = computed(() => adminObservations(this.auth, this.order()?.observations));
  readonly paymentError = signal("");
  readonly statusError = signal("");
  readonly intake = new OrderIntakeForm();
  readonly editing = signal(false);
  readonly draft = signal("");
  readonly validDraft = computed(() => validHistoryWork(this.draft()));
  readonly resultsPath = this.auth.hasFeature("history_orders") ? "/orders" : "/history";
  readonly payments = HISTORY_PAYMENT_NAMES;
  readonly statuses = ORDER_STATUS_NAMES;
  readonly formatShortDate = formatShortDate;
  readonly formatCustomerPhone = formatCustomerPhone;
  updateCustomer(client: Client): void {
    this.order.update(order => order?.customer.id === client.id ? { ...order, customer: { id: client.id, displayName: client.displayName, phone: client.phone, type: client.type } } : order);
  }
  updateVehicle(vehicle: Vehicle): void {
    this.order.update(order => order?.vehicle.id === vehicle.id ? { ...order, vehicle: { ...order.vehicle, ...vehicle } } : order);
  }
  readonly formatMileageKm = formatMileageKm;
  readonly paymentOptions = Object.keys(
    HISTORY_PAYMENT_NAMES,
  ) as HistoryPaymentStatus[];
  readonly relatedRecordsEditable = computed(() => !!this.order() && !("view" in this.order()!));
  private readonly simpleDetail = computed(() => this.order()?.mode === "simple");
  readonly showStatus = computed(() => {
    const order = this.order();
    return order?.mode === "monetary"
      ? this.auth.user()?.subscription?.planCode !== "history" || this.auth.user()?.subscription?.historyTrackOperationalStatus === true
      : order?.tracking?.operationalStatusEnabled === true;
  });
  readonly showPayment = computed(() => {
    const order = this.order();
    return order?.mode === "monetary"
      ? this.auth.user()?.subscription?.planCode !== "history" || this.auth.user()?.subscription?.historyTrackPayment === true
      : order?.tracking?.paymentEnabled === true;
  });
  readonly canEdit = computed(() => this.simpleDetail() &&
    this.order()?.actions?.edit === true && this.auth.hasPermission("orders.edit"));
  readonly canPay = computed(() => this.simpleDetail() && this.showPayment() &&
    this.order()?.actions?.changePayment === true &&
    (this.auth.hasPermission("orders.manage_payment") || this.auth.hasPermission("orders.edit")));
  readonly transitions = computed(() => {
    if (!this.simpleDetail() || !this.showStatus() || !this.auth.hasPermission("orders.change_status")) return [];
    return (this.order()?.actions?.allowedStatuses ?? []).filter(
      s => s !== "cancelled" || this.auth.hasPermission("orders.cancel"),
    );
  });

  constructor() {
    super();
    this.watchOrder();
  }

  protected fetchOrder(id: string) {
    return this.route.snapshot.data?.["serviceProjection"]
      ? this.orders.serviceVisit(id)
      : this.orders.historyOrder(id);
  }

  protected hasDraft() {
    return this.editing() || this.confirmingCancellation();
  }

  protected resetDetail() {
    this.dismissCancellation();
    this.editing.set(false);
    this.draft.set("");
    this.intake.load({ externalFolio: null, mileageKm: null });
    this.paymentError.set("");
    this.statusError.set("");
  }

  setAssignee(value: string) {
    const order = this.order();
    if (!order || !this.assignment() || !this.canEdit() || this.editing() || value === (order.assignee?.id ?? "") ||
        (!value && this.assignment()?.assigneeRequired)) return;
    this.update(order, this.orders.updateHistoryOrder(order.id, { assigneeId: value || null }));
  }

  edit() {
    if (!this.canEdit()) return;
    const order = this.order()!;
    this.intake.load(order);
    this.draft.set(order.workPerformed);
    this.editing.set(true);
  }
  saveWork() {
    const order = this.order();
    if (!order || !this.editing() || !this.canEdit() || !this.validDraft() || this.intake.invalid) return;
    const changes = this.intake.changes();
    const workPerformed = this.draft().trim();
    if (workPerformed === order.workPerformed && !Object.keys(changes).length) {
      this.editing.set(false);
      return;
    }
    this.update(order, this.orders.updateHistoryOrder(order.id, {
      ...changes,
      ...(workPerformed !== order.workPerformed ? { workPerformed } : {}),
    }));
  }
  pay(payment: HistoryPaymentStatus) {
    const order = this.order();
    if (order && !this.editing() && this.paymentOptions.includes(payment) && this.canPay() && payment !== order.paymentStatus)
      this.update(order, this.orders.changeHistoryPayment(order.id, payment), this.paymentError);
  }
  changeStatus(status: OrderStatus) {
    const order = this.order();
    if (!order || this.saving() || this.editing() || !this.transitions().includes(status)) return;
    if (status === "cancelled") {
      this.statusError.set("");
      this.confirmingCancellation.set(true);
      this.cancelDialog?.nativeElement.showModal();
      return;
    }
    this.update(order, this.orders.changeHistoryStatus(order.id, status), this.statusError);
  }
  closeCancellation() {
    if (!this.saving()) this.dismissCancellation();
  }
  confirmCancellation() {
    const order = this.order();
    if (!this.confirmingCancellation() || !order || this.saving() || this.editing() || !this.transitions().includes("cancelled")) return;
    this.update(order, this.orders.changeHistoryStatus(order.id, "cancelled"), this.statusError);
  }
  private dismissCancellation() {
    this.confirmingCancellation.set(false);
    this.cancelDialog?.nativeElement.close();
  }
  selectPayment(select: HTMLSelectElement) {
    const payment = select.value as HistoryPaymentStatus;
    select.value = this.order()?.paymentStatus ?? "";
    this.pay(payment);
  }
  selectStatus(select: HTMLSelectElement) {
    const status = select.value as OrderStatus;
    select.value = this.order()?.status ?? "";
    this.changeStatus(status);
  }
  private update(
    current: HistoryOrder | ServiceVisit,
    request: Observable<HistoryOrder>,
    errorTarget = this.error,
  ) {
    if (this.saving() || current.mode !== "simple") return;
    this.beginSaving();
    errorTarget.set("");
    request.pipe(takeUntil(this.orderChanged), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (order) => {
        if (this.order() !== current) return;
        this.order.set(order);
        this.dismissCancellation();
        this.saving.set(false);
        this.editing.set(false);
      },
      error: (err: unknown) => {
        if (this.order() !== current) return;
        errorTarget.set(apiErrorMessage(err, "No pudimos actualizar la orden."));
        this.saving.set(false);
      },
    });
  }
}
