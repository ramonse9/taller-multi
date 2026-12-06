import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { DatePipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { catchError, EMPTY, Observable, switchMap } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/http/api-error";
import {
  HistoryOrder,
  ServiceVisit,
  HISTORY_PAYMENT_NAMES,
  HistoryPaymentStatus,
  OrderStatus,
} from "./order.models";
import { OrdersService } from "./orders.service";
import { OrderIntakeFieldsComponent, OrderIntakeForm } from "./order-intake-fields.component";
import { validHistoryWork } from "./history-work";

const statuses = {
  in_progress: "En proceso",
  completed: "Terminada",
  cancelled: "Cancelada",
} satisfies Record<OrderStatus, string>;

@Component({
  imports: [DatePipe, RouterLink, OrderIntakeFieldsComponent],
  templateUrl: "./history-order-detail.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryOrderDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  readonly order = signal<HistoryOrder | ServiceVisit | null>(null);
  readonly error = signal("");
  readonly saving = signal(false);
  readonly intake = new OrderIntakeForm();
  readonly editing = signal(false);
  readonly draft = signal("");
  readonly validDraft = computed(() => validHistoryWork(this.draft()));
  readonly resultsPath = this.auth.hasFeature("history_orders") ? "/orders" : "/history";
  readonly payments = HISTORY_PAYMENT_NAMES;
  readonly statuses = statuses;
  readonly paymentOptions = Object.keys(
    HISTORY_PAYMENT_NAMES,
  ) as HistoryPaymentStatus[];
  private readonly simpleDetail = computed(() => {
    const order = this.order();
    return order?.mode === "simple" && !("view" in order);
  });
  readonly canEdit = computed(
    () =>
      this.simpleDetail() &&
      this.order()?.status === "in_progress" &&
      this.auth.hasPermission("orders.edit"),
  );
  readonly canPay = computed(
    () =>
      this.simpleDetail() &&
      (this.auth.hasPermission("orders.manage_payment") ||
        this.auth.hasPermission("orders.edit")),
  );
  readonly transitions = computed(() => {
    if (
      !this.simpleDetail() ||
      !this.auth.hasPermission("orders.change_status")
    )
      return [];
    const status = this.order()?.status;
    const options: OrderStatus[] =
      status === "in_progress"
        ? ["completed", "cancelled"]
        : status === "completed"
          ? ["in_progress", "cancelled"]
          : ["in_progress"];
    return options.filter(
      (s) => s !== "cancelled" || this.auth.hasPermission("orders.cancel"),
    );
  });

  constructor() {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          this.order.set(null);
          this.editing.set(false);
          this.saving.set(false);
          this.error.set("");
          const id = params.get("id")!;
          const request: Observable<HistoryOrder | ServiceVisit> = this.route
            .snapshot.data?.["serviceProjection"]
            ? this.orders.serviceVisit(id)
            : this.orders.historyOrder(id);
          return request.pipe(
            catchError((err: unknown) => {
              this.error.set(
                apiErrorMessage(err, "No pudimos consultar la orden."),
              );
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((order) => this.order.set(order));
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
    if (order && this.canPay() && payment !== order.paymentStatus)
      this.update(order, this.orders.changeHistoryPayment(order.id, payment));
  }
  changeStatus(status: OrderStatus) {
    const order = this.order();
    if (order && this.transitions().includes(status))
      this.update(order, this.orders.changeHistoryStatus(order.id, status));
  }
  private update(
    current: HistoryOrder | ServiceVisit,
    request: Observable<HistoryOrder>,
  ) {
    if (this.saving() || current.mode !== "simple") return;
    this.saving.set(true);
    this.error.set("");
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (order) => {
        if (this.order() !== current) return;
        this.order.set(order);
        this.saving.set(false);
        this.editing.set(false);
      },
      error: (err: unknown) => {
        if (this.order() !== current) return;
        this.error.set(apiErrorMessage(err, "No pudimos actualizar la orden."));
        this.saving.set(false);
      },
    });
  }
}
