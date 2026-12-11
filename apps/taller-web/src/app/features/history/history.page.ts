import { VehicleHistoryPrintComponent } from "../vehicles/vehicle-history-print.component";
import { OrderListCustomerComponent } from "../orders/order-list-customer.component";
import { AuthService } from "../../core/auth/auth.service";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  DestroyRef,
  OnInit,
} from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Subscription, finalize } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { invalidOrderSearch, ORDER_SEARCH_HINT } from "../orders/order-search";
import { formatShortDate } from "../../core/dates/date-format";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { OrderListVehicleComponent } from "../orders/order-list-vehicle.component";
import { WorkPreviewComponent } from "./work-preview.component";
import { environment } from "../../../environments/environment";
import { HISTORY_PAYMENT_NAMES, ORDER_STATUS_NAMES, ServiceVisit } from "../orders/order.models";

@Component({
  selector: "app-service-history-list",
  imports: [VehicleHistoryPrintComponent,OrderListCustomerComponent, RouterLink, OrderListVehicleComponent, WorkPreviewComponent],
  templateUrl: "./history.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryPage implements OnInit {
  private readonly auth = inject(AuthService);
  readonly canViewVehicles = this.auth.hasPermission("vehicles.view");
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private activeRequest?: Subscription;
  readonly searchHint = ORDER_SEARCH_HINT;
  readonly showStatus = computed(() => {
    const subscription = this.auth.user()?.subscription;
    return subscription?.planCode !== "history" || subscription.historyTrackOperationalStatus;
  });
  readonly showPayment = computed(() => {
    const subscription = this.auth.user()?.subscription;
    return subscription?.planCode !== "history" || subscription.historyTrackPayment;
  });
  statusVisible(visit: ServiceVisit) {
    return this.showStatus() && (visit.mode !== "simple" || visit.tracking?.operationalStatusEnabled === true);
  }
  paymentVisible(visit: ServiceVisit) {
    return this.showPayment() && (visit.mode !== "simple" || visit.tracking?.paymentEnabled === true);
  }
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly filters = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly search = computed(() => this.filters().get("search") ?? "");
  readonly page = computed(() => {
    const page = Number(this.filters().get("page"));
    return Number.isSafeInteger(page) && page > 0 ? page : 1;
  });
  readonly formatShortDate = formatShortDate;
  readonly statuses = ORDER_STATUS_NAMES;
  readonly payments = HISTORY_PAYMENT_NAMES;
  readonly status = computed(() => {
    const value = this.filters().get("status");
    return value && Object.hasOwn(this.statuses, value) ? value : "";
  });
  readonly paymentStatus = computed(() => {
    const value = this.filters().get("paymentStatus");
    return value && Object.hasOwn(this.payments, value) ? value : "";
  });
  readonly draft = signal(this.route.snapshot.queryParamMap.get("search") ?? "");
  readonly invalidSearch = computed(() => invalidOrderSearch(this.draft()));
  readonly visits = {
    value: signal<{ items: ServiceVisit[]; hasNextPage: boolean } | undefined>(undefined),
    isLoading: signal(false),
    error: signal(false),
    reload: () => this.load(),
  };

  ngOnInit() {
    this.auth.contextUpdated.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.draft.set(params.get("search") ?? "");
      this.load();
    });
  }

  changeText(value: string) {
    this.draft.set(value);
    this.activeRequest?.unsubscribe();
    this.visits.isLoading.set(false);
    this.visits.error.set(false);
  }

  onSearchInput(value: string, status: string, paymentStatus: string) {
    if (!value.trim()) {
      this.find("", status, paymentStatus);
      return;
    }
    this.changeText(value);
  }

  private load() {
    this.activeRequest?.unsubscribe();
    this.visits.error.set(false);
    const removed: Record<string, null> = {};
    if (!this.showStatus() && this.filters().has("status")) removed["status"] = null;
    if (!this.showPayment() && this.filters().has("paymentStatus")) removed["paymentStatus"] = null;
    if (Object.keys(removed).length) {
      void this.router.navigate([], {
        relativeTo: this.route, queryParamsHandling: "merge", replaceUrl: true,
        queryParams: { ...removed, page: null },
      });
      return;
    }
    if (this.invalidSearch() || invalidOrderSearch(this.search())) {
      this.visits.isLoading.set(false);
      return;
    }
    const params: Record<string, string> = { search: this.search().trim(), page: String(this.page()) };
    if (this.showStatus() && this.status()) params["status"] = this.status();
    if (this.showPayment() && this.paymentStatus()) params["paymentStatus"] = this.paymentStatus();
    for (const key of ["customerId", "vehicleId"]) {
      const value = this.filters().get(key);
      if (value) params[key] = value;
    }
    this.visits.isLoading.set(true);
    const vehicleId = this.filters().get("vehicleId");
    // The vehicle endpoint accepts pagination only; combined filters use the general endpoint with the same exact ID.
    const vehicleOnly = vehicleId && !params["search"] && !params["customerId"] && !params["status"] && !params["paymentStatus"];
    const endpoint = vehicleOnly ? `/vehicles/${encodeURIComponent(vehicleId)}/service-history` : "/service-history";
    const requestParams = vehicleOnly ? { page: params["page"] } : params;
    this.activeRequest = this.http.get<{ items: ServiceVisit[]; hasNextPage: boolean }>(environment.apiUrl + endpoint, { params: requestParams })
      .pipe(finalize(() => this.visits.isLoading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (result) => this.visits.value.set(result), error: () => this.visits.error.set(true) });
  }

  changePage(page: number) {
    if (this.invalidSearch()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: "merge",
      queryParams: { page },
    });
  }

  find(text: string, status: string, paymentStatus: string) {
    this.changeText(text);
    if (this.invalidSearch()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: "merge",
      queryParams: {
        search: text.trim() || null,
        status: this.showStatus() ? status || null : null,
        paymentStatus: this.showPayment() ? paymentStatus || null : null,
        page: null,
      },
    }).then((changed) => { if (!changed) this.load(); });
  }
}
