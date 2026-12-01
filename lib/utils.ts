/** Formatting + small helpers. */

/** Format integer cents as Malaysian Ringgit display. */
export function formatRM(cents: number): string {
  return `RM ${(cents / 100).toFixed(2)}`;
}

/** "2m ago" / "just now" style label from a date. */
export function timeAgo(date: Date | string): string {
  const then = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.max(0, Math.floor((Date.now() - then.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

/** Elapsed minutes since a timestamp (for KDS aging badges). */
export function elapsedMinutes(date: Date | string): number {
  const then = typeof date === "string" ? new Date(date) : date;
  return Math.max(0, Math.floor((Date.now() - then.getTime()) / 60000));
}

/** Minimal class-name joiner (no deps). */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
