export const ORDER_SEARCH_HINT = "Escribe al menos 3 caracteres para buscar";

export function invalidOrderSearch(value: string): boolean {
  const length = value.trim().length;
  return length > 0 && length < 3;
}
