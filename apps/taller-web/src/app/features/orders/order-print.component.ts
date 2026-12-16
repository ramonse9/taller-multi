import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnChanges,
  ViewChild,
  computed,
  inject,
  DestroyRef,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { AuthService } from "../../core/auth/auth.service";
import { PdfPreviewComponent } from "../../shared/pdf/pdf-preview.component";
import { PdfPrintButtonComponent } from "../../shared/pdf/pdf-print-button.component";
import { VehicleHistoryPrintComponent } from "../vehicles/vehicle-history-print.component";
import { OrdersService } from "./orders.service";

@Component({
  selector: "app-order-print",
  imports: [PdfPreviewComponent, PdfPrintButtonComponent, VehicleHistoryPrintComponent],
  template: `
    @if (canPrint()) {
      <div class="grid w-36 max-w-full gap-2">
        <button
          appPdfPrintButton
          type="button"
          aria-label="Imprimir orden"
          (click)="print()"
          [disabled]="disabled || preview.opened()"
        >
          {{ preview.loading() ? "Generando…" : "Orden" }}
        </button>
        @if (order.vehicle?.id; as vehicleId) {
          <app-vehicle-history-print
            [vehicleId]="vehicleId"
            [disabled]="disabled"
            [inOrderDetail]="true"
          />
        }
      </div>
      <app-pdf-preview #preview />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderPrintComponent implements OnChanges {
  @Input({ required: true }) order!: {
    id: string;
    folio: string;
    mode: "simple" | "monetary";
    vehicle?: { id: string };
  };
  @Input() disabled = false;
  @ViewChild(PdfPreviewComponent) private preview?: PdfPreviewComponent;
  private readonly auth = inject(AuthService);
  private readonly orders = inject(OrdersService);
  private readonly destroyRef = inject(DestroyRef);
  private orderKey = "";
  readonly canPrint = computed(() => {
    const user = this.auth.user();
    return (
      !!user?.companyId &&
      !user.mustChangePassword &&
      ["company_admin", "admin", "user"].includes(user.role) &&
      this.auth.hasPermission("orders.view") &&
      (this.auth.hasFeature("history_orders") ||
        this.auth.hasFeature("service_orders"))
    );
  });

  constructor() {
    let context = this.contextKey();
    this.auth.contextUpdated
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const next = this.contextKey();
        if (next !== context) this.preview?.reset();
        context = next;
      });
  }

  ngOnChanges(): void {
    const key = `${this.order?.mode}/${this.order?.id}`;
    if (key !== this.orderKey || this.disabled) this.preview?.reset();
    this.orderKey = key;
  }

  print(): void {
    if (!this.canPrint() || this.disabled || !this.order?.id) return;
    const { id, mode, folio } = this.order;
    const safeFolio =
      folio.replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "sin-folio";
    this.preview?.open(
      () => this.orders.pdf(id, mode),
      `orden-${mode === "simple" ? "simple" : "servicio"}-${safeFolio}.pdf`,
    );
  }

  private contextKey(): string {
    const user = this.auth.user();
    return JSON.stringify([
      user?.id,
      user?.companyId,
      user?.role,
      user?.mustChangePassword,
      user?.subscription,
      user?.permissions,
    ]);
  }
}
