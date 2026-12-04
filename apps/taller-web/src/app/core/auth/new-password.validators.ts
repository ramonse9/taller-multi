import { ValidatorFn, Validators } from "@angular/forms";

export const newPasswordValidators: ValidatorFn[] = [
  Validators.required,
  Validators.pattern(/^(?=.*[A-Z])(?=.*[0-9]).+$/),
  ({ value }) => {
    if (!value) return null;
    // Count Unicode characters like the API, including a presentation selector with its character.
    const password = (value as string).replace(/([^\uFE0E\uFE0F])[\uFE0E\uFE0F]/gu, "$1");
    const length = Array.from(password).length;
    if (length < 7) return { minlength: { requiredLength: 7, actualLength: length } };
    if (length > 14) return { maxlength: { requiredLength: 14, actualLength: length } };
    return null;
  },
];
