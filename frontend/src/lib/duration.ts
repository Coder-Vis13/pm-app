/**
 * Readable durations (ticket 21). Metrics arrive as hours with decimals;
 * people read "18d 8h" or "12 days", not "440.0h".
 */

function plural(n: number, unit: string): string {
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
}

/** A compact figure: "18d 8h", "2d", "5h", "30m". */
export function formatDuration(hours: number): string {
  const minutes = Math.round(hours * 60);
  if (minutes > 0 && minutes < 60) return `${minutes}m`;

  const wholeHours = Math.round(hours);
  const days = Math.floor(wholeHours / 24);
  const rest = wholeHours % 24;
  if (days === 0) return `${rest}h`;
  if (rest === 0) return `${days}d`;
  return `${days}d ${rest}h`;
}

/** For a sentence: "12 days", "30 hours", "15 minutes". */
export function formatDurationWords(hours: number): string {
  if (hours >= 48) return plural(Math.round(hours / 24), "day");
  if (hours >= 1) return plural(Math.round(hours), "hour");
  return plural(Math.round(hours * 60), "minute");
}
