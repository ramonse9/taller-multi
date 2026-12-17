import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
} from "@angular/forms";
import { finalize } from "rxjs";
import { apiErrorMessage } from "../../core/http/api-error";
import { PdfPreviewComponent } from "../../shared/pdf/pdf-preview.component";
import { PdfPrintButtonComponent } from "../../shared/pdf/pdf-print-button.component";
import {
  WorkshopInformation,
  WorkshopInformationFields,
  WorkshopInformationService,
  WorkshopLogoSize,
} from "./workshop-information.service";

const LIMITS = {
  displayName: 150,
  contactAddress: 300,
  contactPhone: 40,
  contactEmail: 254,
} as const;
const PHONE = /^\+?(?:\d|\(\d+\)|[ .-])+$/;
const PHONE_DIGITS = /^(?:\D*\d){7,15}\D*$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOGO_MAX_HEIGHT = { small: 112, medium: 176, large: 240 } as const;
type ContactField = Exclude<keyof WorkshopInformationFields, "logoSize">;

function optionalText(
  limit: number,
  valid: (value: string) => boolean,
): ValidatorFn {
  return ({ value }: AbstractControl<string>) => {
    const text = value.trim();
    if (Array.from(text).length > limit) return { maxlength: true };
    return text && !valid(text) ? { format: true } : null;
  };
}

@Component({
  selector: "app-workshop-information-form",
  imports: [ReactiveFormsModule, PdfPreviewComponent, PdfPrintButtonComponent],
  templateUrl: "./workshop-information-form.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkshopInformationFormComponent {
  private readonly information = inject(WorkshopInformationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly builder = inject(FormBuilder).nonNullable;
  readonly selectedLogo = input<File | null>(null);
  readonly data = signal<WorkshopInformation | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal("");
  readonly saveError = signal("");
  readonly notice = signal("");
  readonly limits = LIMITS;
  readonly form = this.builder.group({
    displayName: [
      "",
      optionalText(LIMITS.displayName, (text) => !text.includes("\u0000")),
    ],
    contactAddress: [
      "",
      optionalText(LIMITS.contactAddress, (text) => !text.includes("\u0000")),
    ],
    contactPhone: [
      "",
      optionalText(
        LIMITS.contactPhone,
        (text) => PHONE.test(text) && PHONE_DIGITS.test(text),
      ),
    ],
    contactEmail: [
      "",
      optionalText(LIMITS.contactEmail, (text) => EMAIL.test(text)),
    ],
    logoSize: this.builder.control<WorkshopLogoSize>("medium"),
  });
  readonly logoSize = toSignal(this.form.controls.logoSize.valueChanges, {
    initialValue: "medium" as const,
  });
  readonly logoMaxHeight = computed(() => LOGO_MAX_HEIGHT[this.logoSize()]);

  constructor() {
    this.load();
  }

  load(): void {
    if (this.loading() || this.data()) return;
    this.loading.set(true);
    this.loadError.set("");
    this.information
      .get()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (information) => this.setData(information),
        error: (error: unknown) =>
          this.loadError.set(
            apiErrorMessage(
              error,
              "No pudimos cargar la información del taller.",
            ),
          ),
      });
  }

  save(): void {
    const saved = this.data();
    if (!saved || this.saving()) return;
    this.saveError.set("");
    this.notice.set("");
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { logoSize, ...values } = this.form.getRawValue();
    const changes: Partial<WorkshopInformationFields> = {};
    for (const field of Object.keys(values) as ContactField[]) {
      const value = values[field].trim() || null;
      if (value !== saved[field]) changes[field] = value;
    }
    if (logoSize !== saved.logoSize) changes.logoSize = logoSize;
    if (!Object.keys(changes).length) {
      this.setData(saved);
      return;
    }

    this.saving.set(true);
    this.information
      .update(changes)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (information) => {
          this.setData(information);
          this.notice.set("Se guardó la información del taller.");
        },
        error: (error: unknown) =>
          this.saveError.set(
            apiErrorMessage(
              error,
              "No pudimos guardar la información del taller. Intenta nuevamente.",
            ),
          ),
      });
  }

  openPreview(preview: PdfPreviewComponent): void {
    if (!this.data() || this.saving() || preview.opened()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const draft = this.form.getRawValue();
    const logo = this.selectedLogo();
    preview.open(
      () => this.information.preview(draft, logo),
      "vista-previa-taller.pdf",
    );
  }

  fieldError(field: ContactField): string {
    const control = this.form.controls[field];
    if (!control.touched || !control.invalid) return "";
    if (control.hasError("maxlength"))
      return `Escribe hasta ${LIMITS[field]} caracteres.`;
    if (field === "contactPhone")
      return "Escribe un teléfono válido de 7 a 15 dígitos.";
    if (field === "contactEmail")
      return "Escribe un correo de contacto válido.";
    return "Quita los caracteres no válidos.";
  }

  private setData(information: WorkshopInformation): void {
    this.data.set(information);
    this.form.reset({
      displayName: information.displayName ?? "",
      contactAddress: information.contactAddress ?? "",
      contactPhone: information.contactPhone ?? "",
      contactEmail: information.contactEmail ?? "",
      logoSize: information.logoSize,
    });
  }
}
