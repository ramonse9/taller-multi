export function phoneSearchDigits(value: string): string | null {
  value = value.trim();
  // Only phone-shaped input enables normalization; general text keeps its literal search.
  // Parentheses must be balanced and non-nested, and + is allowed only at the start.
  if (!/^\+?(?:[0-9 -]|\([0-9][0-9 -]*\))+$/.test(value)) return null;
  const digits = value.replace(/[^0-9]/g, '');
  return digits.length >= 4 ? digits : null;
}

export function phoneSearchPattern(value: string): string | null {
  const digits = phoneSearchDigits(value);
  return digits ? `%${digits}%` : null;
}
