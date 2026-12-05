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
  HistoryPaymentStatus,
  OrderStatus,
} from "./order.models";
import { OrdersService } from "./orders.service";
import { validHistoryWork } from "./history-work";

const payments = {
  pending: "Pendiente",
  deposit: "Anticipo",
  paid: "Pagado",
} satisfies Record<HistoryPaymentStatus, string>;
const statuses = {
  in_progress: "En proceso",
  completed: "Terminada",
  cancelled: "Cancelada",
} satisfies Record<OrderStatus, string>;

@Component({
  imports: [DatePipe, RouterLink],
  templateUrl: "./history-order-detail.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryOrderDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  readonly order = signal<HistoryOrder | null>(null);
  readonly error = signal("");
  readonly saving = signal(false);
  readonly editing = signal(false);
  readonly draft = signal("");
  readonly validDraft = computed(() => validHistoryWork(this.draft()));
  readonly payments = payments;
  readonly statuses = statuses;
  readonly paymentOptions = Object.keys(payments) as HistoryPaymentStatus[];
  readonly canEdit = computed(
    () =>
      this.order()?.status === "in_progress" &&
      this.auth.hasPermission("orders.edit"),
  );
  readonly canPay = computed(
    () =>
      this.auth.hasPermission("orders.manage_payment") ||
      this.auth.hasPermission("orders.edit"),
  );
  readonly transitions = computed(() => {
    if (!this.auth.hasPermission("orders.change_status")) return [];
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
          return this.orders.historyOrder(params.get("id")!).pipe(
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
    this.draft.set(this.order()!.workPerformed);
    this.editing.set(true);
  }
  saveWork() {
    const order = this.order();
    if (order && this.canEdit() && this.validDraft())
      this.update(order, this.orders.updateHistoryWork(order.id, this.draft()));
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
  private update(current: HistoryOrder, request: Observable<HistoryOrder>) {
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
