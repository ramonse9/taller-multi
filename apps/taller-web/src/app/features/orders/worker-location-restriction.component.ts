import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from "@angular/core";
import { AuthService } from "../../core/auth/auth.service";

@Component({
  selector: "app-worker-location-restriction",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block px-4 py-10 sm:py-20" },
  template: `
    <section
      class="form-card-tw mx-auto grid max-w-md justify-items-center gap-5 p-6 text-center sm:p-8"
    >
      <span
        class="grid size-14 place-items-center rounded-full bg-[var(--cream)] text-[var(--orange-dark)]"
      >
        <svg
          aria-hidden="true"
          class="size-7"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        >
          <rect x="4.5" y="10" width="15" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14.5v2" />
        </svg>
      </span>
      <h1 class="text-balance text-xl font-bold sm:text-2xl" role="alert">
        {{ message() }}
      </h1>
      <div class="grid w-full gap-3 sm:grid-cols-2">
        <button
          type="button"
          class="primary min-h-12"
          [disabled]="loading()"
          [attr.aria-busy]="loading()"
          (click)="retry.emit()"
        >
          {{ loading() ? "Reintentando…" : "Reintentar" }}
        </button>
        <button
          type="button"
          class="secondary-tw min-h-12"
          (click)="auth.logout()"
        >
          Cerrar sesión
        </button>
      </div>
    </section>
  `,
})
export class WorkerLocationRestrictionComponent {
  protected readonly auth = inject(AuthService);
  readonly message = input.required<string>();
  readonly loading = input.required<boolean>();
  readonly retry = output<void>();
}
