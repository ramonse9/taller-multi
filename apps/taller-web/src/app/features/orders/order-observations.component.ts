import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { AuthService } from "../../core/auth/auth.service";
import { OrderObservation } from "./order.models";

export function adminObservations(auth: AuthService, observations?: OrderObservation[]) {
  const user = auth.user();
  if (
    (user?.role !== "company_admin" && user?.role !== "admin") ||
    !user.subscription?.usable ||
    !auth.hasPermission("orders.view")
  )
    return null;
  // Previous observations remain visible after the workshop disables worker access.
  return observations?.length ||
    user.subscription.orderAssignment?.workerAccessEnabled
    ? observations
    : null;
}

const timestamp = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

@Component({
  selector: "app-order-observations",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block min-w-0" },
  template: `
    <section class="form-card-tw min-w-0 p-4 sm:p-5" aria-label="Observaciones">
      <p class="eyebrow">USO INTERNO</p>
      <div class="flex items-center justify-between gap-2">
        <h2 class="font-[var(--display)] text-2xl font-semibold">
          Observaciones
        </h2>
        <span class="bg-[var(--cream)] px-2 py-1 font-[var(--mono)] text-xs">{{
          observations().length
        }}</span>
      </div>
      <ng-content />
      <ul class="mt-3 divide-y divide-[var(--line)]">
        @for (item of observations(); track item.id) {
          <li class="min-w-0 py-3 last:pb-0 [overflow-wrap:anywhere]">
            <p class="whitespace-pre-wrap [overflow-wrap:anywhere]">{{ item.observation }}</p>
            <div
              class="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--muted)]"
            >
              <strong class="min-w-0">{{ item.createdByName }}</strong>
              <time [attr.datetime]="item.createdAt">{{
                formatTime(item.createdAt)
              }}</time>
            </div>
          </li>
        } @empty {
          @if (!editing()) {
            <li class="text-sm text-[var(--muted)]">
              Aún no hay observaciones.
            </li>
          }
        }
      </ul>
    </section>
  `,
})
export class OrderObservationsComponent {
  readonly observations = input.required<OrderObservation[]>();
  readonly editing = input(false);

  formatTime(value: string) {
    return timestamp.format(new Date(value));
  }
}
