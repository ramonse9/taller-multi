import { HttpClient } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { finalize, Subscription } from "rxjs";
import { environment } from "../../../environments/environment";

interface WorkerOrders {
  items: {
    id: string;
    folio: string;
    vehicle: string;
    licensePlate: string | null;
  }[];
  hasNextPage: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto max-w-4xl px-4 py-8 sm:px-8">
      <header class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 class="font-[var(--display)] text-4xl font-semibold tracking-tight">
          Mis órdenes
        </h1>
        <button
          class="secondary-tw"
          type="button"
          (click)="load(page())"
          [disabled]="loading()"
        >
          Actualizar
        </button>
      </header>
      @if (loading()) {
        <p role="status">Cargando órdenes…</p>
      } @else if (result(); as orders) {
        <ul
          class="form-card-tw divide-y divide-[#d5dce3] dark:divide-[#38516d]"
        >
          @for (order of orders.items; track order.id) {
            <li
              class="grid items-center gap-2 p-5 sm:grid-cols-[7rem_1fr_auto]"
            >
              <strong class="font-[var(--mono)]">#{{ order.folio }}</strong>
              <span class="break-words font-semibold">{{ order.vehicle }}</span>
              <span class="text-sm">{{
                order.licensePlate || "Sin placa"
              }}</span>
            </li>
          } @empty {
            <li class="p-5">
              {{
                page() === 1
                  ? "No tienes órdenes asignadas."
                  : "No hay más órdenes."
              }}
            </li>
          }
        </ul>
        @if (orders.hasNextPage || page() > 1) {
          <nav
            class="mt-4 flex justify-between"
            aria-label="Páginas de mis órdenes"
          >
            <button
              class="secondary-tw"
              [disabled]="page() === 1"
              (click)="load(page() - 1)"
            >
              Anterior
            </button>
            <button
              class="secondary-tw"
              [disabled]="!orders.hasNextPage"
              (click)="load(page() + 1)"
            >
              Siguiente
            </button>
          </nav>
        }
      } @else {
        <p class="form-error" role="alert">
          No pudimos consultar tus órdenes. Pulsa Actualizar para volver a
          intentarlo.
        </p>
      }
    </main>
  `,
})
export class WorkerOrdersPage {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  readonly result = signal<WorkerOrders | null>(null);
  readonly page = signal(1);
  readonly loading = signal(false);

  constructor() {
    this.load(1);
  }

  @HostListener("document:visibilitychange")
  onVisibilityChange() {
    if (document.hidden) {
      this.request?.unsubscribe();
      this.result.set(null);
    } else {
      this.load(this.page());
    }
  }

  load(page: number) {
    this.request?.unsubscribe();
    this.result.set(null);
    this.loading.set(true);
    this.request = this.http
      .get<WorkerOrders>(environment.apiUrl + "/worker-orders", {
        params: { page },
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (orders) => {
          this.page.set(page);
          this.result.set(orders);
        },
        error: () => this.result.set(null),
      });
  }
}
