import { ObservationDialogComponent } from "./observation-dialog.component";
import { ObservationBadgeComponent } from "./observation-badge.component";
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
import { HttpErrorResponse } from "@angular/common/http";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { finalize, of, Subscription, switchMap } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import {
  workerAccessMessage,
  workerLocationMessage,
} from "../../core/auth/worker-location-error";
import { WorkerLocationRestrictionComponent } from "./worker-location-restriction.component";
import { canAccessWorkerOrders } from "../../core/auth/auth.models";
import { searchValidationMessage } from "../../shared/search/search-validation";
import { WorkerOrders } from "./order.models";
import { OrderRefreshComponent } from "./order-refresh.component";
import { OrdersService } from "./orders.service";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ObservationBadgeComponent,
    ObservationDialogComponent,
    ReactiveFormsModule,
    RouterLink,
    OrderRefreshComponent,
    WorkerLocationRestrictionComponent,
  ],
  templateUrl: "./worker-orders.page.html",
})
export class WorkerOrdersPage {
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private request?: Subscription;
  protected appliedSearch = "";
  readonly search = new FormControl("", { nonNullable: true });
  readonly searchError = signal("");
  readonly result = signal<WorkerOrders | null>(null);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly restriction = signal<string | null>(null);
  readonly error = signal("");

  constructor() {
    this.auth.contextUpdated
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!canAccessWorkerOrders(this.auth.user())) this.accessLost();
      });
    const params = this.route.snapshot.queryParamMap;
    const query = params?.get("search")?.trim() ?? "";
    const page = Number(params?.get("page"));
    if (!searchValidationMessage(query)) {
      this.appliedSearch = query;
      this.search.setValue(query);
    }
    this.load(Number.isSafeInteger(page) && page > 0 ? page : 1);
  }

  @HostListener("document:visibilitychange")
  onVisibilityChange() {
    if (this.document.hidden) {
      this.clear();
    } else {
      this.load(this.page());
    }
  }

  onSearchInput(value: string) {
    this.searchError.set("");
    if (!value && this.appliedSearch) this.find("");
  }

  find(value = this.search.value) {
    this.searchError.set(searchValidationMessage(value));
    if (this.searchError()) return;
    this.appliedSearch = value.trim();
    this.load(1);
  }

  private clear() {
    this.request?.unsubscribe();
    this.result.set(null);
  }

  private accessLost() {
    this.clear();
    this.restriction.set(null);
    this.error.set("Tu cuenta no tiene acceso a Mis órdenes.");
  }

  handleError(error: unknown) {
    this.clear();
    const message = workerLocationMessage(error);
    this.restriction.set(message);
    if (message) return;
    this.error.set(
      error instanceof HttpErrorResponse && error.status === 0
        ? "Revisa tu conexión y pulsa Actualizar para volver a intentarlo."
        : (workerAccessMessage(error) ??
            "No pudimos consultar tus órdenes. Pulsa Actualizar para volver a intentarlo."),
    );
  }

  load(page: number) {
    if (!canAccessWorkerOrders(this.auth.user())) return this.accessLost();
    this.clear();
    this.error.set("");
    this.page.set(page);
    this.loading.set(true);
    void this.router.navigate([], {
      relativeTo: this.route,
      replaceUrl: true,
      queryParams: {
        page: page > 1 ? page : null,
        search: this.appliedSearch || null,
      },
    });
    const context = this.restriction()
      ? this.auth.reloadWorkerContext()
      : of(undefined);
    this.request = context
      .pipe(
        switchMap(() => this.orders.workerOrders(page, this.appliedSearch)),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (orders) => {
          this.restriction.set(null);
          this.result.set(orders);
        },
        error: (error) => this.handleError(error),
      });
  }
}
