import { formatWorkshopTime } from "./order-refresh.component";
import { HttpErrorResponse } from "@angular/common/http";
import {
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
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
  filter,
  finalize,
  fromEvent,
  map,
  merge,
  Observable,
  Subject,
  Subscription,
  takeUntil,
  throttleTime,
} from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/http/api-error";
import { OrderAssigneeSelectComponent, workshopAssignment } from "./order-assignee-select.component";
import type { ServiceVisit } from "./order.models";
import { OrderContactEditorComponent } from "./order-contact-editor.component";
import { OrderRemindersPanelComponent } from "./order-reminders-panel.component";
import { OrdersService } from "./orders.service";

@Directive()
export abstract class OrderDetailBase<
  T extends Pick<ServiceVisit, "id" | "mode" | "status" | "assignee" | "workshopTime">,
> {
  protected readonly route = inject(ActivatedRoute);
  protected readonly orders = inject(OrdersService);
  protected readonly destroyRef = inject(DestroyRef);
  protected readonly orderChanged = new Subject<void>();
  private readonly document = inject(DOCUMENT);
  private read?: Subscription;
  private readFailed = false;
  readonly auth = inject(AuthService);
  readonly order = signal<T | null>(null);
  readonly assignment = workshopAssignment(this.auth);
  readonly canAssign = computed(() => {
    const order = this.order();
    return !!order && order.status !== "cancelled" && !!this.assignment() &&
      this.auth.hasPermission("orders.edit") &&
      (this.auth.hasFeature("history_orders") || this.auth.hasFeature("service_orders"));
  });
  private noticeTimer?: ReturnType<typeof setTimeout>;
  readonly notice = signal("");
  readonly error = signal("");
  readonly saving = signal(false);
  readonly updatedAt = signal("");
  readonly refreshing = signal(false);
  private readonly backgroundRead = signal(false);
  protected readonly showSpinner = computed(
    () => this.refreshing() && !this.backgroundRead(),
  );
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
  protected assignmentBlocked(): boolean { return false; }
  protected onLoaded(_order: T): void {}

  protected watchOrder(): void {
    this.destroyRef.onDestroy(() => clearTimeout(this.noticeTimer));
    this.watchReturn();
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

  private watchReturn(): void {
    const view = this.document.defaultView;
    if (!view) return;
    merge(
      fromEvent(this.document, "visibilitychange"),
      fromEvent(view, "focus"),
      fromEvent<PageTransitionEvent>(view, "pageshow").pipe(
        filter((event) => event.persisted),
      ),
    )
      .pipe(
        filter(
          () => this.document.visibilityState === "visible" && !!this.order(),
        ),
        // A single return can emit visibilitychange, pageshow and focus.
        throttleTime(500),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.refresh(true));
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
    this.readFailed = false;
    this.order.set(null);
    clearTimeout(this.noticeTimer);
    this.notice.set("");
    this.updatedAt.set("");
    this.error.set("");
    this.saving.set(false);
    this.resetDetail();
  }

  protected busy(): boolean {
    return !!(
      this.saving() ||
      this.hasDraft() ||
      (this.assignee && this.assignee.draft() !== (this.order()?.assignee?.id ?? "")) ||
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
    this.readFailed = false;
    this.saving.set(true);
  }

  protected showNotice(message: string): void {
    clearTimeout(this.noticeTimer);
    this.notice.set(message);
    this.noticeTimer = setTimeout(() => this.notice.set(""), 3000);
  }

  setAssignee(value: string): void {
    const order = this.order();
    if (
      !order || !this.canAssign() || this.saving() || this.assignmentBlocked() ||
      value === (order.assignee?.id ?? "") ||
      (!value && this.assignment()?.assigneeRequired)
    ) return;
    const selected = value
      ? this.assignee?.options().find(person => person.id === value && person.isActive)
      : null;
    if (this.assignee && value && !selected) return;
    this.beginSaving();
    this.notice.set("");
    this.error.set("");
    this.orders.assignResponsible(order.mode, order.id, value || null).pipe(
      takeUntil(this.orderChanged),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: () => {
        // The API returns 204. Reflect the confirmed choice even if a draft defers the GET.
        if (selected !== undefined) {
          this.order.update(current => current && { ...current, assignee: selected });
        }
        this.saving.set(false);
        this.showNotice("Responsable actualizado.");
        this.refresh();
      },
      error: err => this.error.set(apiErrorMessage(err, "No pudimos actualizar el responsable.")),
    });
  }

  refresh(background = false): void {
    const previous = this.order();
    if (!this.orderId || this.refreshing() || (previous && this.busy())) return;
    this.backgroundRead.set(background);
    this.refreshing.set(true);
    if (!background) this.error.set("");
    this.read = this.fetchOrder(this.orderId)
      .pipe(
        takeUntil(this.orderChanged),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.refreshing.set(false);
          this.backgroundRead.set(false);
        }),
      )
      .subscribe({
        next: (order) => {
          // A local edit or save may have started while the GET was in flight.
          if (this.order() !== previous || (previous && this.busy())) return;
          // A successful background read resolves a connection error, not a failed save.
          if (this.readFailed) this.error.set("");
          this.readFailed = false;
          this.order.set(order);
          this.updatedAt.set(formatWorkshopTime(order.workshopTime));
          this.onLoaded(order);
          // On first render these children load themselves.
          if (previous) {
            if (!this.reminders?.loading()) this.reminders?.reload(background);
            this.assignee?.load(background);
          }
        },
        error: (err: unknown) => {
          if (
            err instanceof HttpErrorResponse &&
            [401, 403, 404].includes(err.status)
          ) {
            this.clearDetail();
          } else if (
            background ||
            this.order() !== previous ||
            (previous && this.busy())
          )
            return;
          this.readFailed = true;
          this.error.set(
            apiErrorMessage(err, "No pudimos consultar la orden."),
          );
        },
      });
  }
}
