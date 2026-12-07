/** Separate thousands with non-breaking spaces, keeping the stored value numeric. */
export function formatMileageKm(value: number): string {
  return `${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")} km`;
}
