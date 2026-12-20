/**
 * Ce dont une case planifiee ou pointee est faite : les shifts ou pointages
 * du jour (ORIGIN de la fiche), chacun avec ses heures, sa duree, ses heures
 * prestees et ses pauses payee et non payee. Les absences restent dans leurs
 * propres lignes.
 */
export interface SheetDayLine {
  start: string;
  end: string;
  /** Du debut a la fin, pauses comprises. */
  span: number;
  /** Prestees : la duree moins les pauses non payees. */
  hours: number;
  /** Minutes. */
  pausePaid: number;
  pauseUnpaid: number;
}

const minutes = (value: unknown): number => {
  const number = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(number) ? Math.max(0, number) : 0;
};

const clock = (time: string): number | null => {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

/** Du debut a la fin en heures, apres minuit si la fin vient avant (19:00 -> 01:00 = 6 h). */
const spanOf = (start: string, end: string): number => {
  const from = clock(start);
  const to = clock(end);
  if (from === null || to === null) return 0;
  return ((to - from + 24 * 60) % (24 * 60)) / 60;
};

/** Les lignes de chaque jour pour une vue, dans l'ordre de debut ; les jours sans ligne sont omis. */
export const dayLines = (
  origin: Record<string, any[]> | null | undefined,
  view: 'PLANNED' | 'CLOCKIN',
): Record<string, SheetDayLine[]> => {
  const byDate: Record<string, SheetDayLine[]> = {};
  if (!origin || typeof origin !== 'object' || Array.isArray(origin)) return byDate;
  Object.entries(origin).forEach(([date, entries]) => {
    if (!Array.isArray(entries)) return;
    const lines = entries
      .filter((entry) => entry?.shiftType === view && entry?.absence !== true)
      .map((entry) => {
        const start = String(entry.startTime ?? '').slice(0, 5);
        const end = String(entry.endTime ?? '').slice(0, 5);
        return {
          start,
          end,
          span: spanOf(start, end),
          hours: minutes(entry.worktime) / 60,
          pausePaid: minutes(entry.pause_paid),
          pauseUnpaid: minutes(entry.pause_unpaid),
        };
      })
      .sort((a, b) => a.start.localeCompare(b.start));
    if (lines.length > 0) byDate[date] = lines;
  });
  return byDate;
};
