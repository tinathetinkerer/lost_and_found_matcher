/** Format an ISO timestamp for display; falls back to the raw value. */
export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Format a 0-1 match score as a whole percentage. */
export function formatScore(score: number): string {
  return `${Math.round((Number.isFinite(score) ? score : 0) * 100)}%`;
}
