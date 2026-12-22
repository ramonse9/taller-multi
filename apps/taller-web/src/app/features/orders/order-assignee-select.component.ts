import {
  ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, linkedSignal,
  OnInit, output, signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { finalize, Subscription } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { Collaborator, CollaboratorsService } from "../collaborators/collaborators.service";

export function workshopAssignment(auth: AuthService) {
  return computed(() => {
    const subscription = auth.user()?.subscription;
    return subscription?.usable && subscription.orderAssignment?.enabled
      ? subscription.orderAssignment : null;
  });
}

@Component({
  selector: "app-order-assignee-select",
  imports: [FormsModule],
  host: { class: "block min-w-0" },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="block min-w-0">
      {{ filter() ? 'Filtrar por responsable' : 'Responsable' }}{{ required() ? ' (obligatorio)' : '' }}
      <select class="field-control w-full" [disabled]="busy() || loading() || failed()"
        [required]="required()" [ngModel]="draft()" (ngModelChange)="choose($event)"
        [ngModelOptions]="{standalone: true}">
        @if (filter()) {
          <option value="">Todos los responsables</option>
          <option value="unassigned">Sin asignar</option>
        } @else {
          <option value="" [disabled]="required()">{{ required() ? 'Selecciona un responsable' : 'Sin asignar' }}</option>
        }
        @for (person of options(); track person.id) {
          <option [value]="person.id" [disabled]="!filter() && !person.isActive">
            {{ person.fullName }}{{ person.isActive ? '' : ' (inactivo)' }}
          </option>
        }
      </select>
    </label>
    @if (loading()) { <small role="status">Cargando colaboradores…</small> }
    @if (failed()) {
      <p class="field-error" role="alert">No pudimos cargar los colaboradores.
        <button class="client-action" type="button" (click)="load()">Reintentar</button>
      </p>
    } @else if (!loading() && !filter() && !activeCount()) {
      <small>No hay colaboradores activos para asignar.</small>
    }
    @if (confirm() && draft() !== value()) {
      <button class="primary mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 font-semibold sm:w-auto"
        type="button"
        [disabled]="busy() || failed() || loading() || (required() && !draft())"
        (click)="selected.emit(draft())">
        <svg aria-hidden="true" class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
          <path d="M7 3v6h9V3M7 21v-8h10v8" />
        </svg>
        Guardar responsable
      </button>
    }
  `,
})
export class OrderAssigneeSelectComponent implements OnInit {
  private readonly collaborators = inject(CollaboratorsService);
  private readonly destroyRef = inject(DestroyRef);
  readonly value = input("");
  readonly filter = input(false);
  readonly confirm = input(false);
  readonly required = input(false);
  readonly busy = input(false);
  readonly selected = output<string>();
  readonly draft = linkedSignal(() => this.value());
  private readonly people = signal<Collaborator[]>([]);
  readonly activeCount = computed(() => this.people().filter(person => person.isActive).length);
  readonly options = computed(() => this.people().filter(person =>
    this.filter() || person.isActive || person.id === this.value(),
  ));
  readonly loading = signal(false);
  readonly failed = signal(false);

  ngOnInit() { this.load(); }

  private request?: Subscription;

  load(background = false) {
    if (this.request && !this.request.closed) return;
    if (!background) {
      this.loading.set(true);
      this.failed.set(false);
    }
    this.request = this.collaborators.orderOptions().pipe(
      finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: people => {
        if (background && this.draft() !== this.value()) return;
        this.people.set(people);
        this.failed.set(false);
      },
      error: () => {
        if (!background) this.failed.set(true);
      },
    });
  }

  choose(value: string) {
    this.draft.set(value);
    if (!this.confirm()) this.selected.emit(value);
  }
}
