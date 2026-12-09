import { ChangeDetectionStrategy, Component, DestroyRef, Input, OnChanges, OnDestroy, inject, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Subscription, finalize } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/http/api-error";
import { Client } from "../clients/client.models";
import { ClientsService } from "../clients/clients.service";
import { ClientEditorComponent } from "../clients/client-editor.component";
import { Vehicle } from "../vehicles/vehicle.models";
import { VehiclesService } from "../vehicles/vehicles.service";
import { VehicleEditorComponent } from "../vehicles/vehicle-editor.component";
import { OrderCustomer, OrderVehicle } from "./order.models";

@Component({
  selector: "app-order-contact-editor",
  imports: [ClientEditorComponent, VehicleEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (canEdit()) {
      <button type="button" class="client-action mt-3 inline-block" [disabled]="loading()" (click)="open()">
        {{ loading() ? 'Cargando…' : kind === 'client' ? 'Editar cliente' : 'Editar vehículo' }}
      </button>
    }
    @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
    @if (editingClient(); as client) {
      <app-client-editor [client]="client" (closed)="editingClient.set(null)" (saved)="clientSaved($event)" />
    }
    @if (editingVehicle(); as vehicle) {
      <app-vehicle-editor [clientId]="customer.id" [clientName]="customer.displayName" [vehicle]="vehicle"
        (closed)="editingVehicle.set(null)" (saved)="vehicleSaved($event)" />
    }
  `,
})
export class OrderContactEditorComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) customer!: OrderCustomer;
  @Input({ required: true }) vehicle!: OrderVehicle;
  @Input({ required: true }) kind!: "client" | "vehicle";
  @Input() readOnly = false;
  readonly customerUpdated = output<Client>();
  readonly vehicleUpdated = output<Vehicle>();
  readonly editingClient = signal<Client | null>(null);
  readonly editingVehicle = signal<Vehicle | null>(null);
  readonly loading = signal(false);
  readonly error = signal("");
  private readonly auth = inject(AuthService);
  private readonly clients = inject(ClientsService);
  private readonly vehicles = inject(VehiclesService);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  private identity = "";

  canEdit(): boolean {
    if (this.readOnly) return false;
    const permissions = this.kind === "client" ? ["clients.view", "clients.edit"] : ["vehicles.view", "vehicles.edit", "vehicle_catalog.view"];
    return permissions.every(p => this.auth.hasPermission(p));
  }
  ngOnChanges(): void {
    const identity = `${this.customer.id}:${this.vehicle.id}:${this.kind}:${this.readOnly}`;
    if (identity === this.identity) return;
    this.identity = identity;
    this.request?.unsubscribe();
    this.editingClient.set(null);
    this.editingVehicle.set(null);
    this.error.set("");
  }
  ngOnDestroy(): void { this.request?.unsubscribe(); }
  open(): void {
    if (!this.canEdit() || this.loading() || this.editingClient() || this.editingVehicle()) return;
    this.error.set("");
    this.loading.set(true);
    const customerId = this.customer.id;
    const vehicleId = this.vehicle.id;
    const fail = (err: unknown) => this.error.set(apiErrorMessage(err, "No pudimos cargar los datos para editar. Intenta nuevamente."));
    if (this.kind === "client") {
      this.request = this.clients.getOne(customerId).pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
        .subscribe({ next: client => { if (this.customer.id === customerId && this.canEdit()) this.editingClient.set(client); }, error: fail });
    } else {
      this.request = this.vehicles.list(customerId).pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
        .subscribe({ next: vehicles => {
          if (this.customer.id !== customerId || this.vehicle.id !== vehicleId || !this.canEdit()) return;
          const vehicle = vehicles.find(v => v.id === vehicleId);
          if (vehicle) this.editingVehicle.set(vehicle);
          else this.error.set("No se encontró el vehículo de esta orden.");
        }, error: fail });
    }
  }
  clientSaved(client: Client): void {
    if (client.id !== this.customer.id || !this.canEdit()) return;
    this.editingClient.set(null);
    this.customerUpdated.emit(client);
  }
  vehicleSaved(vehicle: Vehicle): void {
    if (vehicle.id !== this.vehicle.id || !this.canEdit()) return;
    this.editingVehicle.set(null);
    this.vehicleUpdated.emit(vehicle);
  }
}
