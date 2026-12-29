import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from "@angular/core";
import {
  OrderListItem,
  ServiceVisit,
  WorkerOrderListItem,
} from "./order.models";

@Component({
  selector: "app-observation-badge",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block" },
  template: `
    @if (order(); as row) {
      <button
        type="button"
        aria-haspopup="dialog"
        class="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
        [class]="current() ? green : neutral"
        [attr.aria-label]="'Ver ' + label() + ' de la orden #' + row.folio"
        (click)="inspect.emit()"
      >
        <svg
          aria-hidden="true"
          class="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <span>{{ label() }}</span>
      </button>
    }
  `,
})
export class ObservationBadgeComponent {
  readonly order = input.required<
    OrderListItem | ServiceVisit | WorkerOrderListItem
  >();
  readonly current = computed(() => {
    const row = this.order();
    return "hasOwnObservations" in row
      ? row.hasOwnObservations
      : row.assigneeHasObservations;
  });
  readonly label = computed(() => {
    const title = this.current() ? "Observaciones" : "Observaciones anteriores";
    return `${title} (${this.order().observationCount})`;
  });
  readonly inspect = output<void>();
  readonly green =
    "bg-[#cfe9da] text-[#245b3b] dark:bg-[#294e42] dark:text-[#c9f0df]";
  readonly neutral =
    "bg-[#e8edf2] text-[#374759] dark:bg-[#304359] dark:text-[#dee7f2]";
}
