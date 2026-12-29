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
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { finalize, Subscription } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { canAccessWorkerOrders } from "../../core/auth/auth.models";
import { searchValidationMessage } from "../../shared/search/search-validation";
import { WorkerOrders } from "./order.models";
import { OrderRefreshComponent } from "./order-refresh.component";
import { OrdersService } from "./orders.service";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ObservationBadgeComponent, ObservationDialogComponent, ReactiveFormsModule, RouterLink, OrderRefreshComponent],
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

  constructor() {
    this.auth.contextUpdated
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!canAccessWorkerOrders(this.auth.user())) this.clear();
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

  load(page: number) {
    this.clear();
    if (!canAccessWorkerOrders(this.auth.user())) return;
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
    this.request = this.orders
      .workerOrders(page, this.appliedSearch)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (orders) => this.result.set(orders),
        error: () => this.result.set(null),
      });
  }
}
