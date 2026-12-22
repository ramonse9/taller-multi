import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";

export function formatWorkshopTime(value?: string): string {
  if (!value || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return "";
  const hour = Number(value.slice(0, 2));
  return `${hour % 12 || 12}:${value.slice(3)} ${hour < 12 ? "a. m." : "p. m."}`;
}

@Component({
  selector: "app-order-refresh",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "ml-auto block min-w-0 max-w-full" },
  template: `
    <div class="flex flex-wrap items-start justify-end gap-2">
      <button type="button"
        class="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 font-semibold disabled:cursor-not-allowed disabled:opacity-60"
        [class]="primary() ? 'primary w-full sm:w-auto' : 'secondary-tw enabled:hover:border-[#8999a9]'"
        [disabled]="refreshing() || blocked()" [attr.aria-busy]="refreshing()"
        (click)="refresh.emit()">
        <svg aria-hidden="true" class="h-5 w-5 motion-reduce:animate-none" [class.animate-spin]="refreshing()"
          viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
          stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 10a9 9 0 0 0-15-5L3 8m0-5v5h5M3 14a9 9 0 0 0 15 5l3-3m0 5v-5h-5"/>
        </svg>
        Actualizar
      </button>
      <ng-content />
    </div>
    @if (updatedAt()) {
      <p class="mt-2 text-right text-xs text-[#63717d] dark:text-[#afbed0]" role="status">
        Última actualización: {{ updatedAt() }}
      </p>
    }
  `,
})
export class OrderRefreshComponent {
  readonly refreshing = input.required<boolean>();
  readonly primary = input(false);
  readonly blocked = input(false);
  readonly updatedAt = input("");
  readonly refresh = output<void>();
}
