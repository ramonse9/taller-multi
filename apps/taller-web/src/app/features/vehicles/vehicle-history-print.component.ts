import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Input,
  OnChanges,
  ViewChild,
  computed,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Subscription, timeout } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/http/api-error";
import { PdfPreviewComponent } from "../../shared/pdf/pdf-preview.component";
import { PdfPrintButtonComponent } from "../../shared/pdf/pdf-print-button.component";
import { VehiclesService, VehicleHistoryCustomers } from "./vehicles.service";

@Component({
  selector: "app-vehicle-history-print",
  imports: [PdfPreviewComponent, PdfPrintButtonComponent],
  host: { "[hidden]": "!canPrint()" },
  template: `
    @if (canPrint()) {
      <button
        appPdfPrintButton
        type="button"
        [highlighted]="inOrderDetail"
        [class.w-full]="inOrderDetail"
        [attr.aria-label]="inOrderDetail ? 'Imprimir historial del vehículo' : null"
        (click)="print()"
        [disabled]="disabled || loading() || choosing() || preview.opened()"
      >
        @if (inOrderDetail) {
          {{ loading() ? "Consultando…" : "Historial" }}
        } @else {
          {{ loading() ? "Consultando historial…" : "Imprimir historial" }}
        }
      </button>
      @if (message()) {
        <p role="status" class="mt-2 text-sm">{{ message() }}</p>
      }
      @if (error()) {
        <p role="alert" class="form-error">{{ error() }}</p>
      }
      <dialog
        #chooser
        class="dialog-tw m-auto max-h-[90dvh] overflow-y-auto border-0 backdrop:bg-black/50"
        aria-label="Seleccionar historial para imprimir"
        (cancel)="$event.preventDefault(); cancel()"
      >
        <h2>Imprimir historial</h2>
        <p class="mt-3">
          Elige todas las órdenes del vehículo o las de un cliente. Los conteos
          incluyen todo el historial.
        </p>
        @if (summary(); as data) {
          <label class="mt-4 block"
            >Contenido del PDF
            <select
              #selection
              class="field-control"
              [value]="selected()"
              (change)="selected.set(selection.value)"
            >
              <option value="">
                Historial completo ({{ data.totalOrders }} órdenes)
              </option>
              @for (customer of data.customers; track customer.id) {
                <option [value]="customer.id">
                  {{ customer.displayName }} ({{ customer.orderCount }} órdenes)
                </option>
              }
            </select>
          </label>
          @if (data.ordersWithoutCustomer) {
            <p class="mt-3">
              {{ data.ordersWithoutCustomer }} órdenes sin cliente: se incluyen
              únicamente en el historial completo.
            </p>
          }
          <p class="mt-3 text-sm">
            El historial completo es técnico, sin datos personales de clientes
            ni importes.
          </p>
        }
        <footer class="dialog-footer">
          <button type="button" class="ghost-tw" (click)="cancel()">
            Cancelar
          </button>
          <button type="button" class="primary" (click)="confirm()">
            Ver PDF
          </button>
        </footer>
      </dialog>
      <app-pdf-preview #preview />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VehicleHistoryPrintComponent implements OnChanges {
  @Input({ required: true }) vehicleId = "";
  @Input() disabled = false;
  @Input() inOrderDetail = false;
  @ViewChild("chooser") private chooser?: ElementRef<HTMLDialogElement>;
  @ViewChild(PdfPreviewComponent) private preview?: PdfPreviewComponent;
  private readonly auth = inject(AuthService);
  private readonly vehicles = inject(VehiclesService);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  readonly loading = signal(false);
  readonly choosing = signal(false);
  readonly selected = signal("");
  readonly summary = signal<VehicleHistoryCustomers | null>(null);
  readonly message = signal("");
  readonly error = signal("");
  readonly canPrint = computed(() => {
    const user = this.auth.user();
    return (
      !!user?.companyId &&
      !user.mustChangePassword &&
      ["company_admin", "admin", "user"].includes(user.role) &&
      this.auth.hasPermission("orders.view") &&
      this.auth.hasPermission("vehicles.view") &&
      this.auth.hasFeature("vehicle_history") &&
      (this.auth.hasFeature("history_orders") ||
        this.auth.hasFeature("service_orders"))
    );
  });
  constructor() {
    let context = JSON.stringify(this.auth.user());
    this.auth.contextUpdated
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const next = JSON.stringify(this.auth.user());
        if (context !== next) this.reset();
        context = next;
      });
    this.destroyRef.onDestroy(() => this.reset());
  }
  ngOnChanges(): void {
    this.reset();
  }
  print(): void {
    if (
      !this.canPrint() ||
      !this.vehicleId ||
      this.disabled ||
      this.loading() ||
      this.choosing() ||
      this.preview?.opened()
    )
      return;
    this.message.set("");
    this.error.set("");
    this.summary.set(null);
    this.loading.set(true);
    this.request = this.vehicles
      .historyCustomers(this.vehicleId)
      .pipe(timeout(60000))
      .subscribe({
        next: (summary) => {
          this.loading.set(false);
          this.summary.set(summary);
          if (!summary.totalOrders) {
            this.message.set("Este vehículo no tiene órdenes registradas.");
            return;
          }
          if (!summary.customers.length) {
            this.openPdf();
            return;
          }
          if (
            summary.customers.length === 1 &&
            summary.ordersWithoutCustomer === 0
          ) {
            this.openPdf(summary.customers[0].id);
            return;
          }
          this.selected.set("");
          this.choosing.set(true);
          this.chooser?.nativeElement.showModal();
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(
            apiErrorMessage(
              error,
              "No pudimos consultar el historial. Vuelve a intentar imprimir.",
            ),
          );
        },
      });
  }
  confirm(): void {
    if (!this.canPrint() || this.disabled || !this.choosing()) return;
    const clientId = this.selected();
    if (
      clientId &&
      !this.summary()?.customers.some((customer) => customer.id === clientId)
    )
      return;
    this.cancel();
    this.openPdf(clientId || undefined);
  }
  cancel(): void {
    this.choosing.set(false);
    this.chooser?.nativeElement.close();
  }
  private openPdf(clientId?: string): void {
    const id = this.vehicleId;
    this.preview?.open(
      () => this.vehicles.historyPdf(id, clientId),
      "historial-vehiculo.pdf",
    );
  }
  private reset(): void {
    this.request?.unsubscribe();
    this.loading.set(false);
    this.cancel();
    this.summary.set(null);
    this.message.set("");
    this.error.set("");
    this.preview?.reset();
  }
}
