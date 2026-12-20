/** Tables and covers per arrival time ('HH:MM') of each day ('YYYY-MM-DD'), from the Zenchef covers endpoint. */
export type CoversArrivals = Record<string, Record<string, { tables: number; covers: number }>>;

const minutes = (time: string): number => {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
};

/**
 * Tables and covers arriving during a service period (start / end 'HH:MM') over
 * the given days. Same window rule as the shifts of the service view: start
 * included, end excluded, cross-midnight periods (22:00-06:00) included.
 */
export const coversInService = (
  arrivals: CoversArrivals,
  dayKeys: string[],
  start: string,
  end: string,
): { tables: number; covers: number } => {
  const startMinutes = minutes(start);
  const endMinutes = minutes(end);

  return dayKeys.reduce(
    (sum, key) => {
      Object.entries(arrivals[key] ?? {}).forEach(([slot, arrival]) => {
        const slotMinutes = minutes(slot);
        const inService =
          startMinutes <= endMinutes
            ? slotMinutes >= startMinutes && slotMinutes < endMinutes
            : slotMinutes >= startMinutes || slotMinutes < endMinutes;
        if (inService) {
          sum.tables += arrival.tables;
          sum.covers += arrival.covers;
        }
      });
      return sum;
    },
    { tables: 0, covers: 0 },
  );
};
