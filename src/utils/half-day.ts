/**
 * Slightly over half the day, set so that 4h is a half-day on every standard
 * full-time day and on none of the part-time ones. The shortest full-time day in
 * use is 7.2h (36h over five days), and 4 / 7.2 = 0.5556; the shortest part-time
 * day where 4h is clearly a whole one is around 6.2h, and 4 / 6.2 = 0.645.
 */
export const HALF_DAY_RATIO = 0.56;

/** Used when the length of the working day cannot be established at all. */
export const UNKNOWN_DAY_HOURS = 4;

export const DEFAULT_REFERENCE_DAY_HOURS = 8;

/**
 * Hours at or below which an absence is counted as half a day, for a working day
 * of that length.
 *
 * Mirrors HalfDayRule on the backend, which owns the decision. The checkbox is
 * what actually counts once it has been set; this only picks its initial state,
 * so the two only have to agree on the common case, not on every edge.
 *
 * The tolerance matters: half of a 7.6h or 7.8h contractual day is 3.8h or 3.9h,
 * so without it a 4h afternoon off, which everybody calls a half-day, falls on
 * the wrong side by six minutes. It is proportional rather than a flat 4h floor,
 * which would make 4h of a 5h working day a half-day too.
 */
export function halfDayThreshold(referenceDayHours: number): number {
  if (referenceDayHours <= 0) {
    return UNKNOWN_DAY_HOURS;
  }

  return referenceDayHours * HALF_DAY_RATIO;
}

export function isHalfDayByDefault(absenceHours: number, referenceDayHours: number): boolean {
  if (absenceHours <= 0) {
    return false;
  }

  return absenceHours <= halfDayThreshold(referenceDayHours);
}

/**
 * The collaborator's contractual day in hours, from `IUser.defaultHours` which is
 * in seconds. Falls back to 8h when unknown.
 */
export function referenceDayHoursOf(defaultHoursInSeconds?: number | null): number {
  if (!defaultHoursInSeconds || defaultHoursInSeconds <= 0) {
    return DEFAULT_REFERENCE_DAY_HOURS;
  }

  return defaultHoursInSeconds / 3600;
}
