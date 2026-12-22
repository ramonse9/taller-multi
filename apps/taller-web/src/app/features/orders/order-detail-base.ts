import { formatWorkshopTime } from "./order-refresh.component";
import { HttpErrorResponse } from "@angular/common/http";
import {
  computed,
  DestroyRef,
  Directive,
  inject,
  QueryList,
  signal,
  ViewChild,
  ViewChildren,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute } from "@angular/router";
import {
  distinctUntilChanged,
  finalize,
  map,
  Observable,
  Subject,
  Subscription,
  takeUntil,
} from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/http/api-error";
import { OrderAssigneeSelectComponent } from "./order-assignee-select.component";
import { OrderContactEditorComponent } from "./order-contact-editor.component";
import { OrderRemindersPanelComponent } from "./order-reminders-panel.component";
import { OrdersService } from "./orders.service";

@Directive()
export abstract class OrderDetailBase<T extends { id: string; workshopTime?: string }> {
  protected readonly route = inject(ActivatedRoute);
  protected readonly orders = inject(OrdersService);
  protected readonly destroyRef = inject(DestroyRef);
  protected readonly orderChanged = new Subject<void>();
  private read?: Subscription;
  readonly auth = inject(AuthService);
  readonly order = signal<T | null>(null);
  readonly error = signal("");
  readonly saving = signal(false);
  readonly updatedAt = signal("");
  readonly refreshing = signal(false);
  readonly loading = computed(() => this.refreshing() && !this.order());
  orderId = "";

  @ViewChild(OrderRemindersPanelComponent)
  private reminders?: OrderRemindersPanelComponent;
  @ViewChild(OrderAssigneeSelectComponent)
  private assignee?: OrderAssigneeSelectComponent;
  @ViewChildren(OrderContactEditorComponent)
  private contacts?: QueryList<OrderContactEditorComponent>;

  protected abstract fetchOrder(id: string): Observable<T>;
  protected abstract resetDetail(): void;
  protected abstract hasDraft(): boolean;
  protected onLoaded(_order: T): void {}

  protected watchOrder(): void {
    let context = this.accessContext();
    this.route.paramMap
      .pipe(
        map((params) => params.get("id") ?? ""),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((id) => {
        this.orderId = id;
        this.clearDetail();
        this.refresh();
      });
    this.auth.contextUpdated
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const next = this.accessContext();
        if (context !== next) this.clearDetail();
        context = next;
        this.refresh();
      });
  }

  private accessContext(): string {
    const user = this.auth.user();
    return JSON.stringify([
      user?.id,
      user?.companyId,
      user?.role,
      user?.mustChangePassword,
      user?.permissions,
      user?.subscription,
    ]);
  }

  private clearDetail(): void {
    this.orderChanged.next();
    this.order.set(null);
    this.updatedAt.set("");
    this.error.set("");
    this.saving.set(false);
    this.resetDetail();
  }

  protected busy(): boolean {
    return !!(
      this.saving() ||
      this.hasDraft() ||
      this.assignee?.draft() !== this.assignee?.value() ||
      this.contacts?.some(
        (c) => c.loading() || !!c.editingClient() || !!c.editingVehicle(),
      ) ||
      this.reminders?.editor() ||
      this.reminders?.cancelTarget() ||
      this.reminders?.saving()
    );
  }

  protected beginSaving(): void {
    this.read?.unsubscribe();
    this.saving.set(true);
  }

  refresh(): void {
    const previous = this.order();
    if (!this.orderId || this.refreshing() || (previous && this.busy())) return;
    this.refreshing.set(true);
    this.error.set("");
    this.read = this.fetchOrder(this.orderId)
      .pipe(
        takeUntil(this.orderChanged),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.refreshing.set(false)),
      )
      .subscribe({
        next: (order) => {
          // A local edit or save may have started while the GET was in flight.
          if (this.order() !== previous || (previous && this.busy())) return;
          this.order.set(order);
          this.updatedAt.set(formatWorkshopTime(order.workshopTime));
          this.onLoaded(order);
          // On first render these children load themselves.
          if (previous) {
            if (!this.reminders?.loading()) this.reminders?.reload();
            this.assignee?.load();
          }
        },
        error: (err: unknown) => {
          if (
            err instanceof HttpErrorResponse &&
            [401, 403, 404].includes(err.status)
          ) {
            this.clearDetail();
          } else if (this.order() !== previous || (previous && this.busy()))
            return;
          this.error.set(
            apiErrorMessage(err, "No pudimos consultar la orden."),
          );
        },
      });
  }
}
