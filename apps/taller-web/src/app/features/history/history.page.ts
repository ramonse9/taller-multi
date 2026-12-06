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
import { environment } from "../../../environments/environment";
import { HISTORY_PAYMENT_NAMES, ORDER_STATUS_NAMES, ServiceVisit } from "../orders/order.models";

@Component({
  selector: "app-service-history-list",
  imports: [RouterLink, OrderListVehicleComponent],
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
  readonly visits = httpResource<{
    items: ServiceVisit[];
    hasNextPage: boolean;
  }>(() => {
    const params: Record<string, string> = {
      search: this.search(),
      page: String(this.page()),
    };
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

  find(text: string) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: "merge",
      queryParams: { search: text.trim() || null, page: null },
    });
  }
}
