import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  HostListener,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import {
  distinctUntilChanged,
  finalize,
  map,
  Subscription,
} from "rxjs";
import { canAccessWorkerOrders } from "../../core/auth/auth.models";
import { AuthService } from "../../core/auth/auth.service";
import {
  workerAccessMessage,
  workerLocationMessage,
} from "../../core/auth/worker-location-error";
import { WorkerLocationRestrictionComponent } from "./worker-location-restriction.component";
import { formatShortDate } from "../../core/dates/date-format";
import { formatMileageKm } from "./mileage-format";
import { ORDER_STATUS_NAMES, WorkerOrder } from "./order.models";
import { OrdersService } from "./orders.service";
import { formatOrderQuantity } from "./order-quantity";
import { OrderObservationsComponent } from "./order-observations.component";

const observationLimit = 500;

function observationRow() {
  return new FormControl("", {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.pattern(/\S/u),
      Validators.pattern(/^[^\u0000]*$/u),
      ({ value }) =>
        Array.from(value).length > observationLimit
          ? { maxlength: true }
          : null,
    ],
  });
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    OrderObservationsComponent,
    WorkerLocationRestrictionComponent,
  ],
  templateUrl: "./worker-order-detail.page.html",
})
export class WorkerOrderDetailPage {
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly workerId = this.auth.user()?.id;
  private readonly companyId = this.auth.user()?.companyId;
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  private submission?: Subscription;
  private id = "";
  private draftMode?: WorkerOrder["mode"];
  readonly formatDate = formatShortDate;
  readonly mileage = formatMileageKm;
  readonly quantity = formatOrderQuantity;
  readonly observationLimit = observationLimit;
  readonly statuses = ORDER_STATUS_NAMES;
  readonly order = signal<WorkerOrder | null>(null);
  readonly canAddObservations = computed(() => {
    const order = this.order();
    return order?.canAddObservations === true && order.status !== "cancelled";
  });
  readonly loading = signal(false);
  readonly error = signal("");
  readonly restriction = signal<string | null>(null);
  readonly editing = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal("");
  readonly notice = signal("");
  readonly rows = new FormArray([observationRow()]);
  readonly form = new FormGroup({ items: this.rows });

  constructor() {
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.saveError.set(""));
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((params) => params.get("id")!),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((id) => {
        this.id = id;
        this.reset();
        this.load();
      });
    this.auth.contextUpdated
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.sameWorker()) this.deny();
      });
  }

  private sameWorker() {
    const user = this.auth.user();
    return (
      canAccessWorkerOrders(user) &&
      user?.id === this.workerId &&
      user?.companyId === this.companyId
    );
  }

  @HostListener("document:visibilitychange")
  onVisibilityChange() {
    if (this.document.hidden) {
      this.request?.unsubscribe();
      this.order.set(null);
    } else if (!this.saving()) {
      this.load();
    }
  }

  load() {
    if (this.saving()) return;
    if (!this.sameWorker()) return this.deny();
    this.request?.unsubscribe();
    this.order.set(null);
    this.error.set("");
    this.loading.set(true);
    this.request = this.orders.workerOrder(this.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (order) => {
          if (!this.sameWorker() || order.id !== this.id) return this.deny();
          if (this.draftMode && this.draftMode !== order.mode)
            this.clearDraft();
          this.restriction.set(null);
          this.order.set(order);
          if (!this.canAddObservations()) {
            this.editing.set(false);
            this.notice.set("");
          }
        },
        error: (error) => {
          if (this.restrict(error)) return;
          const denied = workerAccessMessage(error);
          if (denied || error?.status === 400) return this.deny(denied);
          this.error.set(
            error?.status === 0
              ? "No pudimos cargar la orden. Revisa tu conexión e inténtalo de nuevo."
              : "No pudimos cargar la orden. Inténtalo de nuevo.",
          );
        },
      });
  }

  characterCount(value: string) {
    return Array.from(value).length;
  }

  // Native maxlength counts UTF-16 units. The API counts Unicode code points.
  limitText(field: HTMLTextAreaElement, row: FormControl<string>) {
    if (field.value.length <= observationLimit) return;
    // Trim the insertion at the caret, preserving any text that follows it.
    const suffix = field.value.slice(field.selectionStart);
    const available = observationLimit - this.characterCount(suffix);
    const before = Array.from(field.value.slice(0, field.selectionStart));
    if (before.length <= available) return;
    const prefix = before.slice(0, Math.max(0, available)).join("");
    row.setValue(prefix + suffix);
    field.setSelectionRange(prefix.length, prefix.length);
  }

  addRow() {
    if (this.saving() || this.rows.length >= 50) return;
    this.rows.push(observationRow());
  }

  removeRow(index: number) {
    if (!this.saving() && this.rows.length > 1) this.rows.removeAt(index);
  }

  edit() {
    const order = this.order();
    if (!order || !this.canAddObservations()) return;
    this.draftMode = order.mode;
    this.notice.set("");
    this.saveError.set("");
    this.editing.set(true);
  }

  cancel() {
    if (!this.saving()) this.clearDraft();
  }

  private clearDraft() {
    this.draftMode = undefined;
    this.editing.set(false);
    this.saveError.set("");
    this.rows.clear();
    this.rows.push(observationRow());
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  save() {
    const order = this.order();
    if (!order || !this.canAddObservations() || !this.editing() || this.saving()) return;
    if (!this.sameWorker()) return this.deny();
    this.saveError.set("");
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.saveError.set("Revisa los campos marcados antes de guardar.");
      return;
    }
    const items = this.rows
      .getRawValue()
      .map((text) => ({ observation: text.trim() }));
    this.saving.set(true);
    this.submission = this.orders
      .addObservations(order.id, items)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.clearDraft();
          this.notice.set(
            created.length === 1
              ? "Observación guardada correctamente."
              : "Observaciones guardadas correctamente.",
          );
          this.order.update(
            (current) =>
              current && {
                ...current,
                observations: [...current.observations, ...created],
              },
          );
          if (!this.document.hidden && !this.order()) this.load();
        },
        error: (error) => {
          this.saving.set(false);
          if (this.restrict(error)) return;
          const denied = workerAccessMessage(error);
          if (denied) {
            this.deny("No se guardó el borrador. " + denied);
            return;
          }
          this.saveError.set(
            "No pudimos guardar las observaciones. Conservamos tu borrador para que puedas volver a intentarlo.",
          );
          // A cancellation may have occurred while the observation was being written.
          if (!this.document.hidden && (error?.status === 400 || !this.order())) this.load();
        },
      });
  }

  private restrict(error: unknown): boolean {
    const message = workerLocationMessage(error);
    this.restriction.set(message);
    if (!message) return false;
    // Keep only the in-memory form. A successful GET must precede showing or saving it again.
    this.order.set(null);
    this.notice.set("");
    this.saveError.set("");
    return true;
  }

  private deny(message?: string | null) {
    this.reset();
    this.error.set(
      message ??
        "Esta orden no está disponible o ya no está asignada a tu cuenta.",
    );
  }

  private reset() {
    this.request?.unsubscribe();
    this.submission?.unsubscribe();
    this.saving.set(false);
    this.order.set(null);
    this.restriction.set(null);
    this.notice.set("");
    this.clearDraft();
  }
}
