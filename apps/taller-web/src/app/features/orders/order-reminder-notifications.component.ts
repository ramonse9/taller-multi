import { HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { finalize, Subscription } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { formatCalendarDate } from "../../core/dates/date-format";
import { canViewOrderReminders } from "./order-reminder-access";
import {
  OrderReminderNotification,
  OrderReminderNotifications,
} from "./order.models";
import { OrdersService } from "./orders.service";

@Component({
  selector: "app-order-reminder-notifications",
  imports: [RouterLink],
  templateUrl: "./order-reminder-notifications.component.html",
  styleUrl: "./order-reminder-notifications.component.css",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderReminderNotificationsComponent implements OnInit {
  @ViewChild("notificationsDialog")
  private dialog?: ElementRef<HTMLDialogElement>;
  private readonly auth = inject(AuthService);
  private readonly orders = inject(OrdersService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  private readonly contextKey = computed(() => {
    const user = this.auth.user();
    return JSON.stringify([
      user?.id,
      user?.companyId,
      user?.role,
      user?.mustChangePassword,
      user?.subscription,
      user?.permissions,
    ]);
  });
  private readonly result = signal<{
    context: string;
    feed: OrderReminderNotifications;
  } | null>(null);

  readonly canView = computed(() => canViewOrderReminders(this.auth));
  readonly feed = computed(() => {
    const result = this.result();
    return this.canView() && result?.context === this.contextKey()
      ? result.feed
      : null;
  });
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly dueCount = computed(() => this.feed()?.dueCount ?? 0);
  private readonly pendingItems = computed(() => {
    const feed = this.feed();
    return feed ? [...feed.today, ...feed.pending] : [];
  });
  readonly pendingCount = computed(() => this.pendingItems().length);
  readonly bellLabel = computed(() => {
    const parts = ["Notificaciones"];
    const overdue = this.dueCount();
    const pending = this.pendingCount();
    if (overdue) {
      parts.push(`${overdue} ${overdue === 1 ? "recordatorio vencido" : "recordatorios vencidos"}`);
    }
    if (pending) {
      parts.push(`${pending} ${pending === 1 ? "recordatorio pendiente" : "recordatorios pendientes"}`);
    }
    return parts.join(", ");
  });
  readonly groups = computed(() => {
    const feed = this.feed();
    return feed
      ? [
          { timing: "overdue", label: "Vencidos", items: feed.overdue },
          { timing: "pending", label: "Pendientes", items: this.pendingItems() },
          { timing: "upcoming", label: "Próximos", items: feed.upcoming },
        ].filter((group) => group.items.length > 0)
      : [];
  });
  readonly formatDate = formatCalendarDate;

  ngOnInit(): void {
    let context = this.contextKey();
    this.auth.contextUpdated
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const next = this.contextKey();
        if (next === context) return;
        context = next;
        this.request?.unsubscribe();
        this.result.set(null);
        this.error.set(false);
        this.close();
        this.refresh();
      });
    this.orders.remindersChanged
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh());
    this.refresh();
  }

  @HostListener("window:focus")
  @HostListener("document:visibilitychange")
  refreshOnReturn(): void {
    if (this.document.visibilityState === "visible" && !this.loading())
      this.refresh();
  }

  refresh(): void {
    if (!this.canView()) return;
    this.request?.unsubscribe();
    const context = this.contextKey();
    const companyId = this.auth.user()?.companyId;
    this.error.set(false);
    this.loading.set(true);
    this.request = this.orders
      .orderReminderNotifications()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (feed) => {
          if (context !== this.contextKey()) return;
          this.result.set({ context, feed });
          if (companyId) this.orders.setReminderCalendar(companyId, feed);
        },
        error: (error: unknown) => {
          if (
            error instanceof HttpErrorResponse &&
            (error.status === 401 || error.status === 403)
          ) {
            this.result.set(null);
          }
          this.error.set(true);
        },
      });
  }

  open(): void {
    const dialog = this.dialog?.nativeElement;
    if (!this.canView() || !dialog || dialog.open) return;
    dialog.showModal();
    if (!this.loading()) this.refresh();
  }

  close(): void {
    this.dialog?.nativeElement.close();
  }

  orderLink(order: OrderReminderNotification["order"]): string[] {
    if (order.mode === "simple") return ["/history", order.id];
    return this.auth.hasFeature("service_orders")
      ? ["/orders", order.id]
      : ["/history/service", order.id];
  }
}
