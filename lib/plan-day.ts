import { differenceInCalendarDays } from "date-fns";

const DAY_MS = 86_400_000;

/**
 * Which day of a plan `now` falls on: 1 on the calendar day it was made, above 7 once the week is over.
 * Uses the local calendar, or UTC where the reader's time zone is unknown (server render).
 */
export function planDay(createdAt: string, now: Date, utc = false): number {
  const made = new Date(createdAt);
  const days = utc
    ? Math.floor(now.getTime() / DAY_MS) - Math.floor(made.getTime() / DAY_MS)
    : differenceInCalendarDays(now, made);
  return Math.max(days, 0) + 1;
}
