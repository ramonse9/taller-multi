const numberFormat = new Intl.NumberFormat("es-MX", {
  maximumFractionDigits: 3,
});

export function formatOrderQuantity(value: string) {
  return numberFormat.format(Number(value));
}
