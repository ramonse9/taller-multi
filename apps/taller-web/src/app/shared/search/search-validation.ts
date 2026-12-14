export function searchValidationMessage(value: string): string {
  const length = value.trim().length;
  if (length > 0 && length < 3) return "Escribe al menos 3 caracteres para buscar";
  if (length > 100) return "La búsqueda admite hasta 100 caracteres.";
  return "";
}
