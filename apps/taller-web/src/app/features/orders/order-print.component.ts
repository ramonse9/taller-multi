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
import { OrdersService } from "./orders.service";

@Component({
  selector: "app-order-print",
  imports: [PdfPreviewComponent],
  template: `
    @if (canPrint()) {
      <button
        type="button"
        class="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 border border-[#7ca9d6] bg-[#dbeafe] px-[0.8rem] py-2 font-semibold text-[#1e3a5f] transition-colors enabled:hover:bg-[#c8e0fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285f8a] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#5e84a6] dark:bg-[#233f58] dark:text-[#d2e8ff] dark:enabled:hover:bg-[#30516f] dark:focus-visible:outline-[#9dccff]"
        (click)="print()"
        [disabled]="disabled || preview.opened()"
      >
        <svg
          aria-hidden="true"
          class="h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M6 9V3h12v6M6 17H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
          <path d="M6 14h12v7H6zM18 12h.01" />
        </svg>
        {{ preview.loading() ? "Generando PDF…" : "Imprimir" }}
      </button>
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
