export function validHistoryWork(text: string): boolean {
  const trimmed = text.trim();
  return (
    trimmed.length > 0 &&
    !trimmed.includes("\u0000") &&
    Array.from(trimmed).length <= 4000
  );
}
