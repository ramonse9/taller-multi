import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import { httpResource } from "@angular/common/http";
import { formatShortDate } from "../../core/dates/date-format";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { OrderListVehicleComponent } from "../orders/order-list-vehicle.component";
import { WorkPreviewComponent } from "./work-preview.component";
import { environment } from "../../../environments/environment";
import { HISTORY_PAYMENT_NAMES, ORDER_STATUS_NAMES, ServiceVisit } from "../orders/order.models";

@Component({
  selector: "app-service-history-list",
  imports: [RouterLink, OrderListVehicleComponent, WorkPreviewComponent],
  templateUrl: "./history.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryPage {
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
  readonly visits = httpResource<{
    items: ServiceVisit[];
    hasNextPage: boolean;
  }>(() => {
    const params: Record<string, string> = {
      search: this.search(),
      page: String(this.page()),
    };
    if (this.status()) params["status"] = this.status();
    if (this.paymentStatus()) params["paymentStatus"] = this.paymentStatus();
    for (const key of ["customerId", "vehicleId"]) {
      const value = this.filters().get(key);
      if (value) params[key] = value;
    }
    return { url: environment.apiUrl + "/service-history", params };
  });

  changePage(page: number) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: "merge",
      queryParams: { page },
    });
  }

  find(text: string, status: string, paymentStatus: string) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: "merge",
      queryParams: {
        search: text.trim() || null,
        status: status || null,
        paymentStatus: paymentStatus || null,
        page: null,
      },
    });
  }
}
