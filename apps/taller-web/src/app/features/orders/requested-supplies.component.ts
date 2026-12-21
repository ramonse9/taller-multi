import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { AuthService } from "../../core/auth/auth.service";
import { RequestedSupply } from "./order.models";

export function adminSupplies(auth: AuthService, supplies?: RequestedSupply[]) {
  const user = auth.user();
  if (
    (user?.role !== "company_admin" && user?.role !== "admin") ||
    !user.subscription?.usable ||
    !auth.hasPermission("orders.view")
  )
    return null;
  // Previous requests remain visible after the workshop disables worker access.
  return supplies?.length ||
    user.subscription.orderAssignment?.workerAccessEnabled
    ? supplies
    : null;
}

const numberFormat = new Intl.NumberFormat("es-MX", {
  maximumFractionDigits: 3,
});
const timestampFormat = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatSupplyQuantity(value: string) {
  return numberFormat.format(Number(value));
}

@Component({
  selector: "app-requested-supplies",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block min-w-0" },
  template: `
    <section
      class="form-card-tw min-w-0 p-4 sm:p-5"
      aria-label="Insumos solicitados"
    >
      <p class="eyebrow">USO INTERNO</p>
      <div class="flex items-center justify-between gap-2">
        <h2 class="font-[var(--display)] text-2xl font-semibold">
          Insumos solicitados
        </h2>
        <span class="bg-[var(--cream)] px-2 py-1 font-[var(--mono)] text-xs">{{
          supplies().length
        }}</span>
      </div>
      <ng-content />
      <ul class="mt-3 divide-y divide-[var(--line)]">
        @for (supply of supplies(); track supply.id) {
          <li class="min-w-0 py-3 last:pb-0 [overflow-wrap:anywhere]">
            <div
              class="flex flex-wrap items-start justify-between gap-x-3 gap-y-1"
            >
              <strong class="min-w-0">{{ supply.description }}</strong>
              <span class="min-w-0 font-[var(--mono)] text-sm font-semibold"
                >{{ quantity(supply.quantity) }} {{ supply.unit }}</span
              >
            </div>
            <div
              class="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--muted)]"
            >
              <span class="min-w-0">{{ supply.createdByName }}</span>
              <time [attr.datetime]="supply.createdAt">{{
                timestamp(supply.createdAt)
              }}</time>
            </div>
          </li>
        } @empty {
          @if (!editing()) {
            <li class="text-sm text-[var(--muted)]">
              Aún no se han solicitado insumos.
            </li>
          }
        }
      </ul>
    </section>
  `,
})
export class RequestedSuppliesComponent {
  readonly supplies = input.required<RequestedSupply[]>();
  readonly editing = input(false);
  readonly quantity = formatSupplyQuantity;

  timestamp(value: string) {
    return timestampFormat.format(new Date(value));
  }
}
