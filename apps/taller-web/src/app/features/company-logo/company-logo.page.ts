import { HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { finalize } from "rxjs";
import { apiErrorMessage } from "../../core/http/api-error";
import { CompanyLogoService } from "./company-logo.service";
import { WorkshopInformationFormComponent } from "./workshop-information-form.component";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"];

@Component({
  selector: "app-company-logo-page",
  imports: [ReactiveFormsModule, WorkshopInformationFormComponent],
  templateUrl: "./company-logo.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompanyLogoPage {
  private readonly logos = inject(CompanyLogoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly previewUrl = signal<string | null>(null);
  readonly file = signal<File | null>(null);
  readonly loading = signal(false);
  readonly action = signal<"save" | "remove" | null>(null);
  readonly busy = computed(() => this.loading() || this.action() !== null);
  readonly loadError = signal("");
  readonly mayHaveLogo = signal(false);
  readonly error = signal("");
  readonly notice = signal("");

  constructor() {
    this.destroyRef.onDestroy(() => this.setPreview(null));
    this.load();
  }

  load(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.loadError.set("");
    this.logos
      .get()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (logo) => {
          this.setPreview(logo);
          this.mayHaveLogo.set(true);
        },
        error: (error: unknown) => {
          this.setPreview(null);
          const status = error instanceof HttpErrorResponse ? error.status : 0;
          if (status === 404) {
            this.mayHaveLogo.set(false);
            return;
          }
          if (status === 502 || status === 503) this.mayHaveLogo.set(true);
          this.loadError.set(
            apiErrorMessage(error, "No pudimos cargar el logotipo."),
          );
        },
      });
  }

  selectFile(input: HTMLInputElement): void {
    const file = input.files?.item(0);
    input.value = "";
    if (!file || this.busy()) return;
    this.file.set(null);
    this.error.set("");
    this.notice.set("");
    if (file.size === 0 || file.size > MAX_LOGO_BYTES) {
      this.error.set(
        "El archivo debe tener contenido y pesar como máximo 2 MB.",
      );
      return;
    }
    if (
      !(file.type
        ? LOGO_TYPES.includes(file.type)
        : /\.(jpe?g|png|webp)$/i.test(file.name))
    ) {
      this.error.set("Selecciona una imagen JPG, PNG o WebP.");
      return;
    }
    this.file.set(file);
  }

  save(): void {
    const file = this.file();
    if (!file || this.busy()) return;
    this.action.set("save");
    this.error.set("");
    this.notice.set("");
    this.logos
      .save(file)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.action.set(null)),
      )
      .subscribe({
        next: () => {
          this.file.set(null);
          this.setPreview(null);
          this.mayHaveLogo.set(true);
          this.notice.set("Se guardó el logotipo del taller.");
          this.load();
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof HttpErrorResponse && error.status === 503
              ? "El almacenamiento de logotipos no está disponible. Pide a quien administra el servidor que revise la configuración de Cloudinary."
              : apiErrorMessage(
                  error,
                  "No pudimos guardar el logotipo. Intenta nuevamente.",
                ),
          ),
      });
  }

  remove(): void {
    if (
      this.busy() ||
      !this.mayHaveLogo() ||
      !window.confirm("¿Eliminar el logotipo del taller?")
    )
      return;
    this.action.set("remove");
    this.error.set("");
    this.notice.set("");
    this.logos
      .remove()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.action.set(null)),
      )
      .subscribe({
        next: () => {
          this.setPreview(null);
          this.mayHaveLogo.set(false);
          this.file.set(null);
          this.loadError.set("");
          this.notice.set("Se eliminó el logotipo del taller.");
        },
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(
              error,
              "No pudimos eliminar el logotipo. Intenta nuevamente.",
            ),
          ),
      });
  }

  private setPreview(blob: Blob | null): void {
    const previous = this.previewUrl();
    this.previewUrl.set(blob ? URL.createObjectURL(blob) : null);
    if (previous) URL.revokeObjectURL(previous);
  }
}
