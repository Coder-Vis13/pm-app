/**
 * Readable durations (ticket 21). Metrics arrive as hours with decimals;
 * people read "55 working days", not "440.0h".
 * The hours are Working Hours, so a day is a working day of 8 of them.
 */

import { plural } from "./plural.ts";

const HOURS_PER_WORKING_DAY = 8;

/**
 * In words: "12 working days", "5 hours", "15 minutes", "<1 minute".
 * Rounds first, then picks the unit, so 7.6h reads "1 working day", not "8 hours".
 */
export function formatDurationWords(hours: number): string {
  const minutes = Math.round(hours * 60);
  if (minutes === 0) return "<1 minute";
  if (minutes < 60) return plural(minutes, "minute");
  const wholeHours = Math.round(hours);
  if (wholeHours >= HOURS_PER_WORKING_DAY) {
    return plural(Math.round(wholeHours / HOURS_PER_WORKING_DAY), "working day");
  }
  return plural(wholeHours, "hour");
}

/** A figure on its own, such as a total or a Baseline: no time reads "None". */
export function formatDurationOrNone(hours: number): string {
  return hours > 0 ? formatDurationWords(hours) : "None";
}
