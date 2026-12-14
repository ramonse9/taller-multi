import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
} from "@angular/forms";
import { finalize, Subscription } from "rxjs";
import { OrderReminderInput } from "./order.models";
import { reminderPresetDate, validReminderDate } from "./order-reminder-date";
import { OrdersService } from "./orders.service";

const MESSAGE_LIMIT = 200;
const validMessage: ValidatorFn = (control) => {
  const message = String(control.value).trim();
  return message.length > 0 &&
    message.length <= MESSAGE_LIMIT &&
    !message.includes("\u0000")
    ? null
    : { invalidReminderMessage: true };
};

export class OrderReminderForm extends FormGroup<{
  message: FormControl<string>;
  dueOn: FormControl<string>;
}> {
  readonly active = signal(false);
  readonly loadingDate = signal(false);

  constructor() {
    super({
      message: new FormControl("", {
        nonNullable: true,
        validators: validMessage,
      }),
      dueOn: new FormControl("", {
        nonNullable: true,
        validators: (control) =>
          validReminderDate(control.value)
            ? null
            : { invalidReminderDate: true },
      }),
    });
  }

  changes(): OrderReminderInput | undefined {
    if (!this.active() || this.invalid) return undefined;
    return {
      message: this.controls.message.value.trim(),
      dueOn: this.controls.dueOn.value,
    };
  }
}

@Component({
  selector: "app-order-reminder-form",
  imports: [ReactiveFormsModule],
  templateUrl: "./order-reminder-form.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderReminderFormComponent {
  private readonly orders = inject(OrdersService);
  private readonly destroyRef = inject(DestroyRef);
  private dateRequest?: Subscription;
  readonly form = input.required<OrderReminderForm>();
  readonly busy = input(false);
  readonly showToggle = input(true);
  readonly dateError = signal("");
  readonly messageLimit = MESSAGE_LIMIT;
  readonly presets = [
    { label: "En 2 semanas", value: "twoWeeks" },
    { label: "En 1 mes", value: "oneMonth" },
    { label: "En 2 meses", value: "twoMonths" },
    { label: "En 3 meses", value: "threeMonths" },
    { label: "En 6 meses", value: "sixMonths" },
  ] as const;

  toggle(active: boolean): void {
    this.clearPresetRequest();
    this.form().active.set(active);
  }

  selectPreset(preset: (typeof this.presets)[number]["value"]): void {
    this.clearPresetRequest();
    const form = this.form();
    form.loadingDate.set(true);
    this.dateRequest = this.orders
      .workshopReminderDate()
      .pipe(
        finalize(() => form.loadingDate.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (localDate) => {
          const date = reminderPresetDate(localDate, preset);
          if (date) {
            form.controls.dueOn.setValue(date);
          } else {
            this.showDateError();
          }
        },
        error: () => this.showDateError(),
      });
  }

  clearPresetRequest(): void {
    this.dateRequest?.unsubscribe();
    this.dateError.set("");
  }

  private showDateError(): void {
    this.dateError.set(
      "No pudimos consultar la fecha del taller. Puedes elegir la fecha manualmente.",
    );
  }
}
