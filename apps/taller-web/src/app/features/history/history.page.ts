import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { httpResource } from "@angular/common/http";
import { DatePipe } from "@angular/common";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { environment } from "../../../environments/environment";

interface Visit {
  mode: "simple" | "monetary";
  id: string;
  folio: string;
  openedAt: string;
  workPerformed: string;
  customer: { displayName: string };
  vehicle: {
    brandName: string;
    modelName: string;
    licensePlate: string | null;
  };
}

@Component({
  imports: [DatePipe, RouterLink],
  templateUrl: "./history.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryPage {
  private readonly route = inject(ActivatedRoute);
  private readonly filters = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  readonly search = signal("");
  readonly page = signal(1);
  readonly visits = httpResource<{ items: Visit[]; hasNextPage: boolean }>(
    () => {
      const params: Record<string, string> = {
        search: this.search(),
        page: String(this.page()),
      };
      for (const key of ["customerId", "vehicleId"]) {
        const value = this.filters().get(key);
        if (value) params[key] = value;
      }
      return { url: environment.apiUrl + "/service-history", params };
    },
  );

  find(text: string) {
    this.page.set(1);
    this.search.set(text.trim());
  }
}
