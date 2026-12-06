import { Component, input } from "@angular/core";
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { OrderIntake } from "./order.models";

export class OrderIntakeForm extends FormGroup<{
  externalFolio: FormControl<string>;
  mileageKm: FormControl<string>;
}> {
  private original: OrderIntake = { externalFolio: null, mileageKm: null };

  constructor() {
    super({
      externalFolio: new FormControl("", {
        nonNullable: true,
        validators: [Validators.maxLength(50)],
      }),
      mileageKm: new FormControl("", {
        nonNullable: true,
        validators: [Validators.pattern(/^\d+$/), Validators.max(2147483647)],
      }),
    });
  }

  load(order: OrderIntake) {
    this.original = {
      externalFolio: order.externalFolio ?? null,
      mileageKm: order.mileageKm ?? null,
    };
    this.reset({
      externalFolio: this.original.externalFolio ?? "",
      mileageKm: this.original.mileageKm?.toString() ?? "",
    });
  }

  changes(): Partial<OrderIntake> {
    const externalFolio =
      this.controls.externalFolio.value.trim().replace(/\s+/g, " ") || null;
    const mileageKm =
      this.controls.mileageKm.value === ""
        ? null
        : Number(this.controls.mileageKm.value);
    const changes: Partial<OrderIntake> = {};
    if (externalFolio !== this.original.externalFolio)
      changes.externalFolio = externalFolio;
    if (mileageKm !== this.original.mileageKm) changes.mileageKm = mileageKm;
    return changes;
  }
}

@Component({
  selector: "app-order-intake-fields",
  imports: [ReactiveFormsModule],
  template: `
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="field-label"
        >Folio externo <span class="font-normal">(opcional)</span>
        <input
          class="field-control mt-1"
          id="order-external-folio"
          maxlength="50"
          placeholder="Ej. ORD-EXCEL-2026-084"
          autocomplete="off"
          [formControl]="form().controls.externalFolio"
        />
      </label>
      <div>
        <label class="field-label" for="order-mileage"
          >Kilometraje de entrada (km)
          <span class="font-normal">(opcional)</span></label
        >
        <input
          class="field-control mt-1"
          id="order-mileage"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          [formControl]="form().controls.mileageKm"
          [attr.aria-invalid]="form().controls.mileageKm.invalid"
          [attr.aria-describedby]="
            form().controls.mileageKm.invalid ? 'order-mileage-error' : null
          "
        />
        @if (form().controls.mileageKm.invalid) {
          <small class="field-error" id="order-mileage-error"
            >Escribe un entero de 0 a 2 147 483 647 km.</small
          >
        }
      </div>
    </div>
  `,
})
export class OrderIntakeFieldsComponent {
  readonly form = input.required<OrderIntakeForm>();
}
