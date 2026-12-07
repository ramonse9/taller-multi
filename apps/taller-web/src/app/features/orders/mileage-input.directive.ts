import { Directive, ElementRef, HostListener, forwardRef, inject } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";

/** Formats the input only; Angular validators and API payloads keep ungrouped digits. */
@Directive({
  selector: "input[appMileageInput]",
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MileageInputDirective), multi: true }],
})
export class MileageInputDirective implements ControlValueAccessor {
  private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private raw = "";
  private onChange = (_value: string) => {};
  private onTouched = () => {};

  writeValue(value: string | null): void {
    this.raw = value ?? "";
    this.element.nativeElement.value = this.format(this.raw);
  }
  registerOnChange(fn: (value: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.element.nativeElement.disabled = disabled; }

  @HostListener("blur") blur(): void { this.onTouched(); }

  @HostListener("input", ["$event"])
  input(event: Event): void {
    const inputType = (event as InputEvent).inputType;
    const element = this.element.nativeElement;
    const position = element.selectionStart ?? element.value.length;
    let raw = element.value.replace(/[ \u00a0\u202f]/g, "");
    let offset = element.value.slice(0, position).replace(/[ \u00a0\u202f]/g, "").length;
    // Deleting a grouping space should delete the adjacent digit, not trap the cursor.
    if (raw === this.raw && /^\d+$/.test(raw)) {
      if (inputType === "deleteContentBackward" && offset > 0) {
        raw = raw.slice(0, offset - 1) + raw.slice(offset);
        offset--;
      } else if (inputType === "deleteContentForward") {
        raw = raw.slice(0, offset) + raw.slice(offset + 1);
      }
    }
    this.raw = raw;
    const formatted = this.format(raw);
    element.value = formatted;
    let cursor = 0;
    let characters = 0;
    while (cursor < formatted.length && characters < offset) {
      if (formatted[cursor] !== " ") characters++;
      cursor++;
    }
    element.setSelectionRange(cursor, cursor);
    this.onChange(raw);
  }

  private format(value: string): string {
    return /^\d+$/.test(value) ? value.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : value;
  }
}
