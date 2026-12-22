import { HttpErrorResponse } from "@angular/common/http";
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Input,
  OnChanges,
  QueryList,
  ViewChildren,
  computed,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  ActivatedRoute,
  NavigationEnd,
  NavigationSkipped,
  NavigationSkippedCode,
  Router,
} from "@angular/router";
import { filter, finalize, Observable, startWith, Subscription } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { formatCalendarDate } from "../../core/dates/date-format";
import { apiErrorMessage } from "../../core/http/api-error";
import {
  OrderReminderForm,
  OrderReminderFormComponent,
} from "./order-reminder-form.component";
import {
  OrderReminder,
  OrderReminderMode,
  OrderReminderResolution,
} from "./order.models";
import { OrdersService } from "./orders.service";

import { canViewOrderReminders } from "./order-reminder-access";

@Component({
  selector: "app-order-reminders-panel",
  imports: [OrderReminderFormComponent],
  templateUrl: "./order-reminders-panel.component.html",
  styles: `
    .reminder-highlighted {
      background: #fff0cf;
      outline: 2px solid #d38a2e;
      outline-offset: 4px;
    }
    :host-context(.dark) .reminder-highlighted {
      background: #42351f;
      outline-color: #e6ad5d;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderRemindersPanelComponent implements OnChanges, AfterViewInit {
  @Input({ required: true }) orderId!: string;
  @Input({ required: true }) mode!: OrderReminderMode;
  @ViewChildren("reminderRow") private rows!: QueryList<
    ElementRef<HTMLElement>
  >;
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private listRequest?: Subscription;
  private mutation?: Subscription;
  private pendingFragment = this.route.snapshot.fragment;
  private highlightTimer?: ReturnType<typeof setTimeout>;

  readonly reminders = signal<OrderReminder[]>([]);
  readonly highlightedReminder = signal<string | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly listError = signal("");
  readonly actionError = signal("");
  readonly notice = signal("");
  readonly editor = signal<{ reminderId: string | null } | null>(null);
  readonly cancelTarget = signal<string | null>(null);
  readonly form = new OrderReminderForm();
  readonly formatDate = formatCalendarDate;
  readonly canView = computed(() => canViewOrderReminders(this.auth));
  readonly canManage = computed(
    () => this.canView() && this.auth.hasPermission("orders.edit"),
  );

  constructor() {
    let context = this.contextKey();
    this.auth.contextUpdated
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const next = this.contextKey();
        if (next === context) return;
        context = next;
        this.reset();
      });
    this.destroyRef.onDestroy(() => clearTimeout(this.highlightTimer));
  }

  ngOnChanges(): void {
    this.reset();
  }

  ngAfterViewInit(): void {
    this.rows.changes
      .pipe(startWith(this.rows), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.revealReminder());
    this.router.events
      .pipe(
        filter(
          (event) =>
            event instanceof NavigationEnd ||
            (event instanceof NavigationSkipped &&
              event.code === NavigationSkippedCode.IgnoredSameUrlNavigation),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.clearHighlight();
        this.pendingFragment = this.route.snapshot.fragment;
        this.revealReminder();
      });
  }

  private revealReminder(): void {
    const id = this.pendingFragment;
    if (!id) return;
    // The list may arrive after navigation. Wait for the matching row to render.
    queueMicrotask(() => {
      if (this.destroyRef.destroyed || this.pendingFragment !== id) return;
      const row = this.rows.find(
        ({ nativeElement }) => nativeElement.id === id,
      )?.nativeElement;
      if (!row) return;
      this.pendingFragment = null;
      this.highlightedReminder.set(id);
      row.focus({ preventScroll: true });
      const reducedMotion = row.ownerDocument.defaultView?.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      row.scrollIntoView({
        block: "center",
        behavior: reducedMotion ? "instant" : "smooth",
      });
      this.highlightTimer = setTimeout(
        () => this.highlightedReminder.set(null),
        4000,
      );
    });
  }

  private clearHighlight(): void {
    clearTimeout(this.highlightTimer);
    this.highlightedReminder.set(null);
  }

  reload(background = false): void {
    if (!this.canView() || !this.orderId || !this.mode) return;
    if (background && this.listRequest && !this.listRequest.closed) return;
    this.listRequest?.unsubscribe();
    if (!background) {
      this.listError.set("");
      this.loading.set(true);
    }
    this.listRequest = this.orders
      .orderReminders(this.mode, this.orderId)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (reminders) => {
          if (background && (this.editor() || this.cancelTarget())) return;
          this.listError.set("");
          this.reminders.set(reminders);
        },
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && [401, 403, 404].includes(error.status)) {
            this.reminders.set([]);
          } else if (background) return;
          this.listError.set(
            apiErrorMessage(error, "No pudimos cargar los recordatorios."),
          );
        },
      });
  }

  openEditor(reminder?: OrderReminder): void {
    if (!this.canAct() || this.editor() || this.cancelTarget()) return;
    if (reminder && !this.isPending(reminder.id)) return;
    this.clearFeedback();
    this.form.reset({
      message: reminder?.message ?? "",
      dueOn: reminder?.dueOn ?? "",
    });
    this.form.active.set(true);
    this.editor.set({ reminderId: reminder?.id ?? null });
  }

  closeEditor(): void {
    if (this.saving()) return;
    this.editor.set(null);
    this.clearFeedback();
  }

  save(): void {
    const editor = this.editor();
    if (!editor || !this.canAct() || this.form.loadingDate()) return;
    this.form.markAllAsTouched();
    const input = this.form.changes();
    if (!input) return;
    const request = editor.reminderId
      ? this.orders.updateOrderReminder(
          this.mode,
          this.orderId,
          editor.reminderId,
          input,
        )
      : this.orders.createOrderReminder(this.mode, this.orderId, input);
    this.apply(
      request,
      editor.reminderId
        ? "Recordatorio actualizado."
        : "Recordatorio agregado.",
    );
  }

  askCancellation(id: string): void {
    if (!this.canAct() || this.editor() || !this.isPending(id)) return;
    this.clearFeedback();
    this.cancelTarget.set(id);
  }

  resolve(id: string, status: OrderReminderResolution): void {
    if (!this.canAct() || this.editor() || !this.isPending(id)) return;
    if (status === "cancelled" && this.cancelTarget() !== id) return;
    this.apply(
      this.orders.resolveOrderReminder(this.mode, this.orderId, id, status),
      status === "attended"
        ? "Recordatorio atendido."
        : "Recordatorio cancelado.",
    );
  }

  statusLabel(reminder: OrderReminder): string {
    if (reminder.status === "attended") return "Atendido";
    if (reminder.status === "cancelled") return "Cancelado";
    const timing = this.timingFor(reminder);
    if (timing === "overdue") return "Vencido";
    if (timing === "upcoming") return "Próximo";
    return "Pendiente";
  }

  timingFor(reminder: OrderReminder): OrderReminder["timing"] {
    if (reminder.status !== "pending") return null;
    const calendar = this.orders.reminderCalendarFor(
      this.auth.user()?.companyId,
    );
    if (!calendar) return reminder.timing;
    if (reminder.dueOn === calendar.localDate) return "today";
    if (reminder.dueOn < calendar.localDate) return "overdue";
    return reminder.dueOn < calendar.upcomingFrom ? "pending" : "upcoming";
  }

  private apply(request: Observable<OrderReminder>, message: string): void {
    this.listRequest?.unsubscribe();
    this.clearFeedback();
    this.saving.set(true);
    this.mutation = request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (reminder) => {
          this.reminders.update((rows) =>
            [...rows.filter((row) => row.id !== reminder.id), reminder].sort(
              (a, b) =>
                a.dueOn.localeCompare(b.dueOn) ||
                a.createdAt.localeCompare(b.createdAt) ||
                a.id.localeCompare(b.id),
            ),
          );
          this.editor.set(null);
          this.cancelTarget.set(null);
          this.notice.set(message);
        },
        error: (error: unknown) => {
          this.actionError.set(
            apiErrorMessage(error, "No pudimos guardar el recordatorio."),
          );
          if (error instanceof HttpErrorResponse && error.status === 409) {
            this.editor.set(null);
            this.cancelTarget.set(null);
            this.reload();
          }
        },
      });
  }

  private canAct(): boolean {
    return (
      this.canManage() && !this.loading() && !this.saving() && !this.listError()
    );
  }

  private isPending(id: string): boolean {
    return this.reminders().some(
      (reminder) => reminder.id === id && reminder.status === "pending",
    );
  }

  private clearFeedback(): void {
    this.notice.set("");
    this.actionError.set("");
  }

  private reset(): void {
    this.listRequest?.unsubscribe();
    this.mutation?.unsubscribe();
    this.clearHighlight();
    this.reminders.set([]);
    this.editor.set(null);
    this.cancelTarget.set(null);
    this.listError.set("");
    this.clearFeedback();
    this.reload();
  }

  private contextKey(): string {
    const user = this.auth.user();
    return JSON.stringify([
      user?.id,
      user?.companyId,
      user?.role,
      user?.mustChangePassword,
      user?.subscription,
      user?.permissions,
    ]);
  }
}
