import { HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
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
import { distinctUntilChanged, finalize, map, Subscription } from "rxjs";
import { canAccessWorkerOrders } from "../../core/auth/auth.models";
import { AuthService } from "../../core/auth/auth.service";
import { formatShortDate } from "../../core/dates/date-format";
import { formatMileageKm } from "./mileage-format";
import { ORDER_STATUS_NAMES, WorkerOrder } from "./order.models";
import { OrdersService } from "./orders.service";
import {
  formatSupplyQuantity,
  RequestedSuppliesComponent,
} from "./requested-supplies.component";

function supplyRow() {
  const text = (max: number) =>
    new FormControl("", {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/\S/u),
        Validators.pattern(/^[^\u0000]*$/u),
        Validators.maxLength(max),
      ],
    });
  return new FormGroup({
    description: text(300),
    quantity: new FormControl("1", {
      nonNullable: true,
      validators: [
        Validators.required,
        ({ value }) => {
          const amount = String(value).trim().replace(",", ".");
          return /^\d*(?:\.\d{1,3})?$/.test(amount) &&
            Number(amount) > 0 &&
            Number(amount) <= 999999999.999
            ? null
            : { quantity: true };
        },
      ],
    }),
    unit: text(80),
  });
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ReactiveFormsModule, RequestedSuppliesComponent],
  templateUrl: "./worker-order-detail.page.html",
})
export class WorkerOrderDetailPage {
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  private submission?: Subscription;
  private id = "";
  readonly formatDate = formatShortDate;
  readonly mileage = formatMileageKm;
  readonly quantity = formatSupplyQuantity;
  readonly statuses = ORDER_STATUS_NAMES;
  readonly order = signal<WorkerOrder | null>(null);
  readonly loading = signal(false);
  readonly error = signal("");
  readonly editing = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal("");
  readonly notice = signal("");
  readonly rows = new FormArray([supplyRow()]);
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
        if (!canAccessWorkerOrders(this.auth.user())) this.deny();
      });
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
    if (!canAccessWorkerOrders(this.auth.user())) return this.deny();
    this.request?.unsubscribe();
    this.order.set(null);
    this.error.set("");
    this.loading.set(true);
    this.request = this.orders
      .workerOrder(this.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (order) => this.order.set(order),
        error: (error) => {
          if (this.accessDenied(error) || error.status === 400) this.deny();
          else
            this.error.set("No pudimos cargar la orden. Inténtalo de nuevo.");
        },
      });
  }

  addRow() {
    if (this.saving() || this.rows.length >= 50) return;
    this.rows.push(supplyRow());
  }

  removeRow(index: number) {
    if (!this.saving() && this.rows.length > 1) this.rows.removeAt(index);
  }

  edit() {
    this.notice.set("");
    this.editing.set(true);
  }

  cancel() {
    if (!this.saving()) this.clearDraft();
  }

  private clearDraft() {
    this.editing.set(false);
    this.saveError.set("");
    this.rows.clear();
    this.rows.push(supplyRow());
  }

  save() {
    const order = this.order();
    if (!order || !this.editing() || this.saving()) return;
    if (!canAccessWorkerOrders(this.auth.user())) return this.deny();
    this.saveError.set("");
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.saveError.set("Revisa los campos marcados antes de guardar.");
      return;
    }
    const items = this.rows.getRawValue().map((row) => ({
      description: row.description.trim(),
      quantity: Number(row.quantity.trim().replace(",", ".")),
      unit: row.unit.trim(),
    }));
    this.saving.set(true);
    this.submission = this.orders
      .requestSupplies(order.id, items)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.clearDraft();
          this.notice.set("Solicitud guardada correctamente.");
          this.order.update(
            (current) =>
              current && {
                ...current,
                requestedSupplies: [...current.requestedSupplies, ...created],
              },
          );
          if (!this.document.hidden && !this.order()) this.load();
        },
        error: (error) => {
          this.saving.set(false);
          if (this.accessDenied(error)) {
            this.deny(true);
            return;
          }
          this.saveError.set(
            "No pudimos guardar la solicitud. Conservamos los campos para que puedas volver a intentarlo.",
          );
          if (!this.document.hidden && !this.order()) this.load();
        },
      });
  }

  private accessDenied(error: unknown) {
    return (
      error instanceof HttpErrorResponse &&
      [401, 403, 404].includes(error.status)
    );
  }

  private deny(onSave = false) {
    this.reset();
    this.error.set(
      (onSave ? "No se guardó la solicitud. " : "") +
        "Esta orden no está disponible o ya no está asignada a tu cuenta.",
    );
  }

  private reset() {
    this.request?.unsubscribe();
    this.submission?.unsubscribe();
    this.saving.set(false);
    this.order.set(null);
    this.notice.set("");
    this.clearDraft();
  }
}
