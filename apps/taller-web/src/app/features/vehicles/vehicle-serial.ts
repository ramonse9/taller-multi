import { ValidatorFn } from "@angular/forms";

export function normalizeVehicleSerial(value: string): string {
  return value.trim().toUpperCase();
}

export const vehicleSerialValidator: ValidatorFn = (control) => {
  const value = normalizeVehicleSerial(control.value ?? "");
  if (!value) return null;
  if (value.length !== 10 && value.length !== 17) return { serialLength: true };
  return /^[A-HJ-NPR-Z0-9]+$/.test(value) ? null : { serialCharacters: true };
};
