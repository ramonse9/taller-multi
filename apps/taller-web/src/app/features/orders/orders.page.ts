import { ObservationDialogComponent } from "./observation-dialog.component";
import { ObservationBadgeComponent } from "./observation-badge.component";
import { OrderAssigneeSelectComponent, workshopAssignment } from "./order-assignee-select.component";
import { searchValidationMessage } from "../../shared/search/search-validation";
import { VehicleHistoryPrintComponent } from "../vehicles/vehicle-history-print.component";
import { OrderListCustomerComponent } from "./order-list-customer.component";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { distinctUntilChanged, finalize, Subscription } from "rxjs";
import { formatShortDate } from "../../core/dates/date-format";
import { apiErrorMessage } from "../../core/http/api-error";
import { ThemeService } from "../../core/theme/theme.service";
import { AuthService } from "../../core/auth/auth.service";
import {
  ORDER_BILLING_STATUS_NAMES,
  ORDER_STATUS_NAMES,
  OrderBillingStatus,
  OrderListItem,
  OrderStatus,
  PaginatedOrders,
} from "./order.models";
import { OrdersService } from "./orders.service";
import { OrderListVehicleComponent } from "./order-list-vehicle.component";
import { HistoryPage } from "../history/history.page";
import { OrderBillingAction, orderBillingAction } from "./order-billing-ui";

const orderStatusFromQuery = (value: string | null): OrderStatus | "" =>
  value === "in_progress" || value === "completed" || value === "cancelled"
    ? value
    : "";

const paymentStatusFromQuery = (value: string | null): boolean | "" => {
  if (value === "true") return true;
  if (value === "false") return false;
  return "";
};

const booleanFromQuery = (value: string | null): boolean => value === "true";

@Component({
  selector: "app-orders-page",
  imports: [ObservationDialogComponent, ObservationBadgeComponent, OrderAssigneeSelectComponent, VehicleHistoryPrintComponent,OrderListCustomerComponent, ReactiveFormsModule, RouterLink, HistoryPage, OrderListVehicleComponent],
  templateUrl: "./orders.page.html",
  host: {
    class: "block min-h-screen",
    "[class.dark]": "theme.isDark()",
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPage implements OnInit {
  readonly searchError = signal("");
  private readonly orders = inject(OrdersService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private activeRequest?: Subscription;
  private readonly initialSearch = this.route.snapshot.queryParamMap.get("search") ?? "";
  private readonly destroyRef = inject(DestroyRef);
  readonly theme = inject(ThemeService);
  readonly auth = inject(AuthService);
  readonly assignment = workshopAssignment(this.auth);
  readonly historyPlan = this.auth.hasFeature("history_orders");
  readonly serviceHistory = this.historyPlan || this.route.snapshot.routeConfig?.path === "history";
  readonly formatShortDate = formatShortDate;

  readonly customerId =
    this.route.snapshot.queryParamMap.get("customerId") ?? "";
  readonly vehicleId = this.route.snapshot.queryParamMap.get("vehicleId") ?? "";
  readonly assigneeFilter = signal(this.route.snapshot.queryParamMap.get("assigneeId") ?? "");
  readonly appliedSearch = signal(this.initialSearch.trim());
  readonly search = new FormControl(this.initialSearch, { nonNullable: true });
  readonly status = new FormControl<OrderStatus | "">(
    orderStatusFromQuery(this.route.snapshot.queryParamMap.get("status")),
    {
      nonNullable: true,
    },
  );
  readonly isPaid = new FormControl<boolean | "">(
    paymentStatusFromQuery(this.route.snapshot.queryParamMap.get("isPaid")),
    {
      nonNullable: true,
    },
  );
  readonly pendingInvoicing = new FormControl(
    booleanFromQuery(this.route.snapshot.queryParamMap.get("pendingInvoicing")),
    { nonNullable: true },
  );
  readonly loading = signal(true);
  readonly error = signal("");
  readonly data = signal<PaginatedOrders>({
    page: 1,
    limit: 20,
    totalItems: 0,
    totalPages: 0,
    hasNextPage: false,
    items: [],
  });

  ngOnInit(): void {
    if (this.serviceHistory) return;
    this.status.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(1));
    this.isPaid.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(1));
    this.pendingInvoicing.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(1));
    const page = Number(this.route.snapshot.queryParamMap.get("page"));
    this.load(Number.isSafeInteger(page) && page > 0 ? page : 1);
  }

  onSearchInput(value: string): void {
    this.searchError.set("");
    if (value === "" && this.appliedSearch()) this.find(value);
  }

  find(text = this.search.value): void {
    this.searchError.set(searchValidationMessage(text));
    if (this.searchError()) return;
    this.appliedSearch.set(text.trim());
    this.load(1);
  }

  filterByAssignee(id: string) {
    this.assigneeFilter.set(id);
    this.load(1);
  }

  load(page = this.data().page): void {
    this.activeRequest?.unsubscribe();
    this.error.set("");
    const validation = searchValidationMessage(this.appliedSearch());
    if (validation) { this.searchError.set(validation); this.loading.set(false); return; }
    this.loading.set(true);
    const assigneeId = this.assignment() ? this.assigneeFilter() || undefined : undefined;
    void this.router.navigate([], { relativeTo: this.route, queryParamsHandling: "merge", replaceUrl: true,
      queryParams: { assigneeId: assigneeId ?? null, search: this.appliedSearch() || null, page: page === 1 ? null : page,
        status: this.status.value || null, isPaid: this.isPaid.value === "" ? null : String(this.isPaid.value),
        pendingInvoicing: this.pendingInvoicing.value || null } });
    this.activeRequest = this.orders
      .list({
        page,
        limit: 20,
        assigneeId,
        search: this.appliedSearch(),
        status: this.status.value,
        customerId: this.customerId || undefined,
        vehicleId: this.vehicleId || undefined,
        isPaid: this.isPaid.value,
        pendingInvoicing: this.pendingInvoicing.value,
      })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (data) => this.data.set(data),
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(error, "No pudimos cargar las órdenes."),
          ),
      });
  }

  statusName(status: OrderStatus): string {
    return ORDER_STATUS_NAMES[status];
  }

  billingStatusName(status: OrderBillingStatus): string {
    return ORDER_BILLING_STATUS_NAMES[status];
  }

  billingAction(order: OrderListItem): OrderBillingAction | null {
    const hasInvoiceAccess =
      this.auth.hasPermission("invoices.view") &&
      this.auth.hasFeatureReadAccess("invoicing");
    return orderBillingAction(order, {
      canView: hasInvoiceAccess,
      canCreate:
        hasInvoiceAccess &&
        this.auth.hasFeature("invoicing") &&
        this.auth.hasPermission("invoices.create"),
      canEdit: hasInvoiceAccess && this.auth.hasPermission("invoices.edit"),
    });
  }

  canViewInvoicing(): boolean {
    return (
      this.auth.hasPermission("invoices.view") &&
      this.auth.hasFeatureReadAccess("invoicing")
    );
  }

  money(value: string | null): string {
    return value === null
      ? "Por definir"
      : new Intl.NumberFormat("es-MX", {
          style: "currency",
          currency: "MXN",
        }).format(Number(value));
  }

  previous(): void {
    if (this.data().page > 1) this.load(this.data().page - 1);
  }

  next(): void {
    if (this.data().hasNextPage) this.load(this.data().page + 1);
  }
}
