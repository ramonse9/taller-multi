import { AuthService } from "../../core/auth/auth.service";
import { newPasswordValidators } from "../../core/auth/new-password.validators";
import { HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { finalize } from "rxjs";
import { apiErrorMessage } from "../../core/http/api-error";
import {
  Collaborator,
  CollaboratorChanges,
  CollaboratorsService,
} from "./collaborators.service";

@Component({
  selector: "app-collaborators-page",
  imports: [ReactiveFormsModule],
  templateUrl: "./collaborators.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CollaboratorsPage implements OnInit {
  private readonly service = inject(CollaboratorsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  readonly workerAccess = computed(() => {
    const subscription = this.auth.user()?.subscription;
    return (
      subscription?.usable &&
      subscription.orderAssignment?.workerAccessEnabled &&
      this.auth.hasPermission("users.manage")
    );
  });
  readonly accountTarget = signal<string | null>(null);
  readonly credentials = new FormGroup({
    username: new FormControl("", {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/^[a-zA-Z][a-zA-Z0-9._-]{1,29}$/),
      ],
    }),
    password: new FormControl("", {
      nonNullable: true,
      validators: newPasswordValidators,
    }),
  });
  readonly rows = signal<Collaborator[] | null>(null);
  readonly editing = signal<Collaborator | null>(null);
  readonly saving = signal(false);
  readonly notice = signal("");
  readonly error = signal("");
  readonly nameError = signal("");
  readonly fullName = new FormControl("", { nonNullable: true });
  readonly isActive = new FormControl(true, { nonNullable: true });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set("");
    this.service
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.rows.set(rows),
        error: (err: unknown) =>
          this.error.set(
            apiErrorMessage(err, "No pudimos cargar los colaboradores."),
          ),
      });
  }

  openAccount(row: Collaborator | null) {
    this.accountTarget.set(row?.id ?? null);
    this.credentials.reset();
    this.error.set("");
    this.notice.set("");
  }

  saveAccess(row: Collaborator) {
    if (!this.workerAccess() || !row.isActive || this.saving()) return;
    if (
      !row.account &&
      (this.accountTarget() !== row.id || this.credentials.invalid)
    ) {
      this.credentials.markAllAsTouched();
      return;
    }
    const request = row.account
      ? this.service.changeAccess(row.id, !row.account.isActive)
      : this.service.createAccount(row.id, this.credentials.getRawValue());
    this.saving.set(true);
    this.error.set("");
    this.notice.set("");
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (account) => {
          this.rows.update(
            (rows) =>
              rows?.map((item) =>
                item.id === row.id ? { ...item, account } : item,
              ) ?? null,
          );
          this.editing.update((item) =>
            item?.id === row.id ? { ...item, account } : item,
          );
          this.openAccount(null);
          this.notice.set(
            account.isActive
              ? "Acceso habilitado para " + account.loginName + "."
              : "Acceso desactivado y sesiones cerradas.",
          );
        },
        error: (err) =>
          this.error.set(
            apiErrorMessage(err, "No pudimos actualizar el acceso."),
          ),
      });
  }

  edit(row: Collaborator | null): void {
    this.openAccount(null);
    this.editing.set(row);
    this.fullName.setValue(row?.fullName ?? "");
    this.isActive.setValue(row?.isActive ?? true);
    this.nameError.set("");
    this.error.set("");
    this.notice.set("");
  }

  save(): void {
    if (this.saving() || !this.rows()) return;
    this.error.set("");
    this.notice.set("");
    const row = this.editing();
    const nameEdited = this.fullName.value !== row?.fullName;
    const name = this.fullName.value.trim().replace(/\s+/g, " ");
    if (nameEdited && (!name || name.length > 180)) {
      this.nameError.set("Escribe un nombre de entre 1 y 180 caracteres.");
      return;
    }
    this.nameError.set("");
    const changes: CollaboratorChanges = {};
    if (row && nameEdited && name !== row.fullName) changes.fullName = name;
    if (row && row.isActive !== this.isActive.value)
      changes.isActive = this.isActive.value;
    if (row && Object.keys(changes).length === 0) {
      this.notice.set("No hay cambios pendientes.");
      return;
    }
    this.saving.set(true);
    const request = row
      ? this.service.update(row.id, changes)
      : this.service.create(name);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => {
          if (row?.account) {
            saved.account = {
              ...row.account,
              isActive: saved.isActive && row.account.isActive,
            };
          }
          this.rows.update((rows) =>
            [
              ...(rows ?? []).filter((item) => item.id !== saved.id),
              saved,
            ].sort(
              (a, b) =>
                Number(b.isActive) - Number(a.isActive) ||
                a.fullName.localeCompare(b.fullName, "es"),
            ),
          );
          this.edit(null);
          this.notice.set(
            row ? "Cambios guardados." : "Colaborador registrado.",
          );
        },
        error: (err: unknown) => {
          if (
            err instanceof HttpErrorResponse &&
            (err.status === 403 || err.status === 401)
          ) {
            this.edit(null);
            this.rows.set(null);
          }
          this.error.set(
            apiErrorMessage(err, "No pudimos guardar el colaborador."),
          );
        },
      });
  }
}
