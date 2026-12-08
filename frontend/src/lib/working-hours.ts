/**
 * Working Hours between two times: Monday to Friday, 09:00 to 17:00 UTC.
 * Same calendar as the backend's `utils/workingTime.ts`; change them together.
 */

const DAY_START_HOUR = 9;
const DAY_END_HOUR = 17;
const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export function workingHoursBetween(start: string, end: string): number {
  const from = Date.parse(start);
  const to = Date.parse(end);
  let worked = 0;

  for (let day = from - (from % MS_PER_DAY); day < to; day += MS_PER_DAY) {
    const weekday = new Date(day).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;

    const overlap =
      Math.min(to, day + DAY_END_HOUR * MS_PER_HOUR) -
      Math.max(from, day + DAY_START_HOUR * MS_PER_HOUR);
    worked += Math.max(0, overlap);
  }

  return worked / MS_PER_HOUR;
}
