import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { rxResource, takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import { finalize } from "rxjs";
import { ClientsService } from "../clients/clients.service";
import { VehiclesService } from "../vehicles/vehicles.service";
import { environment } from "../../../environments/environment";
import { apiErrorMessage } from "../../core/http/api-error";

@Component({
  templateUrl: "./new-history-order.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewHistoryOrderPage {
  private readonly directory = inject(ClientsService);
  private readonly garage = inject(VehiclesService);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly search = signal("");
  readonly page = signal(1);
  readonly work = signal("");
  readonly customer = signal("");
  readonly vehicle = signal("");
  readonly error = signal("");
  readonly saving = signal(false);
  readonly clients = rxResource({
    params: () => ({ search: this.search(), page: this.page() }),
    stream: ({ params }) =>
      this.directory.list({ ...params, limit: 20, isActive: true }),
  });
  readonly vehicles = rxResource({
    params: () => this.customer() || undefined,
    stream: ({ params }) => this.garage.list(params),
  });

  selectCustomer(id: string) {
    this.customer.set(id);
    this.vehicle.set("");
  }
  find(text: string) {
    this.selectCustomer("");
    this.page.set(1);
    this.search.set(text.trim());
  }
  changePage(page: number) {
    this.selectCustomer("");
    this.page.set(page);
  }
  save() {
    const workPerformed = this.work().trim();
    if (this.saving() || !this.customer() || !this.vehicle() || !workPerformed)
      return;
    this.saving.set(true);
    this.error.set("");
    this.http
      .post(environment.apiUrl + "/history-orders", {
        customerId: this.customer(),
        vehicleId: this.vehicle(),
        workPerformed,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl("/home"),
        error: (err: unknown) =>
          this.error.set(apiErrorMessage(err, "No pudimos guardar la orden.")),
      });
  }
}
