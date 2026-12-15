import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { finalize, forkJoin, of } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/http/api-error";
import { formatShortDate } from "../../core/dates/date-format";
import { ThemeService } from "../../core/theme/theme.service";
import {
  Vehicle,
  VehicleHistory,
} from "../vehicles/vehicle.models";
import { VehiclesService } from "../vehicles/vehicles.service";
import { Client } from "./client.models";
import { ClientsService } from "./clients.service";
import { VehicleEditorComponent } from "../vehicles/vehicle-editor.component";
import { ClientEditorComponent } from "./client-editor.component";

@Component({
  selector: "app-client-detail-page",
  imports: [RouterLink, ClientEditorComponent, VehicleEditorComponent],
  templateUrl: "./client-detail.page.html",
  host: {
    class: "block min-h-screen",
    "[class.dark]": "theme.isDark()",
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly clients = inject(ClientsService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  readonly formatShortDate = formatShortDate;

  readonly clientId = this.route.snapshot.paramMap.get("id") ?? "";
  readonly client = signal<Client | null>(null);
  readonly vehicles = signal<Vehicle[]>([]);
  readonly loading = signal(true);
  readonly loadingHistory = signal(false);
  readonly error = signal("");
  readonly notice = signal("");
  readonly clientEditorOpen = signal(false);
  readonly clientEditorFiscalOnly = signal(false);
  readonly clientEditorShowFiscalData = signal(false);
  readonly editorOpen = signal(false);
  readonly editing = signal<Vehicle | null>(null);
  readonly history = signal<VehicleHistory | null>(null);
  readonly canViewVehicles = computed(() =>
    this.auth.hasPermission("vehicles.view"),
  );
  readonly canCreateVehicle = computed(
    () =>
      this.auth.hasPermission("vehicles.create") &&
      this.auth.hasPermission("vehicle_catalog.view"),
  );
  readonly canEditVehicle = computed(
    () =>
      this.auth.hasPermission("vehicles.edit") &&
      this.auth.hasPermission("vehicle_catalog.view"),
  );
  readonly canEditFiscal = computed(
    () =>
      this.auth.hasFeature("invoicing") &&
      this.auth.hasPermission("clients.edit_fiscal"),
  );

  ngOnInit(): void {
    if (!this.clientId) {
      this.error.set("No pudimos identificar al cliente.");
      this.loading.set(false);
      return;
    }
    this.loadPage();
  }

  openClientEditor(showFiscalData = false): void {
    const canEditClient = this.auth.hasPermission("clients.edit");
    const fiscalOnly = !canEditClient && showFiscalData && this.canEditFiscal();
    if (!canEditClient && !fiscalOnly) return;
    this.clientEditorFiscalOnly.set(fiscalOnly);
    this.clientEditorShowFiscalData.set(showFiscalData);
    this.clientEditorOpen.set(true);
  }

  closeClientEditor(): void {
    this.clientEditorOpen.set(false);
    this.clientEditorFiscalOnly.set(false);
  }

  clientSaved(client: Client): void {
    this.client.set(client);
    this.clientEditorOpen.set(false);
    this.showNotice(
      this.clientEditorFiscalOnly()
        ? "Datos fiscales actualizados."
        : "Cliente actualizado.",
    );
    this.clientEditorFiscalOnly.set(false);
  }

  loadPage(): void {
    this.loading.set(true);
    this.error.set("");
    const canViewVehicles = this.canViewVehicles();
    forkJoin({
      client: this.clients.getOne(this.clientId),
      vehicles: canViewVehicles
        ? this.vehiclesService.list(this.clientId)
        : of([] as Vehicle[]),
    })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ client, vehicles }) => {
          this.client.set(client);
          this.vehicles.set(vehicles);
        },
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(error, "No pudimos cargar el detalle del cliente."),
          ),
      });
  }

  openCreate(): void {
    if (!this.canCreateVehicle()) return;
    this.editing.set(null);
    this.editorOpen.set(true);
  }

  openEdit(vehicle: Vehicle): void {
    if (!this.canEditVehicle()) return;
    this.editing.set(vehicle);
    this.editorOpen.set(true);
  }

  vehicleSaved(): void {
    this.editorOpen.set(false);
    this.showNotice(this.editing() ? "Vehículo actualizado." : "Vehículo registrado.");
    this.loadVehicles();
  }

  openHistory(vehicle: Vehicle): void {
    if (!vehicle.numeroSerie) return;
    this.loadingHistory.set(true);
    this.error.set("");
    this.vehiclesService
      .history(vehicle.numeroSerie, vehicle.brandId)
      .pipe(
        finalize(() => this.loadingHistory.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (history) => this.history.set(history),
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(error, "No pudimos consultar el historial."),
          ),
      });
  }

  closeHistory(): void {
    this.history.set(null);
  }

  statusName(status: string): string {
    return (
      {
        in_progress: "En proceso",
        completed: "Terminada",
        cancelled: "Cancelada",
      }[status] ?? status
    );
  }

  private loadVehicles(): void {
    if (!this.canViewVehicles()) return;
    this.vehiclesService
      .list(this.clientId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (vehicles) => this.vehicles.set(vehicles),
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(error, "No pudimos actualizar los vehículos."),
          ),
      });
  }

  private showNotice(message: string): void {
    this.notice.set(message);
    window.setTimeout(() => this.notice.set(""), 3000);
  }
}
