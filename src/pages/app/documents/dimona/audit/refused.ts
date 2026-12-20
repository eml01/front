import moment from 'moment';

/** A shift the Dimona batch could not declare, as the batch answers it. */
export interface RefusedShift {
  shyftId: string;
  errors: string[];
}

interface ListedShift {
  shyftId: string;
  user: { displayName: string };
  start: number;
  end: number;
}

/**
 * One line per shift the batch could not declare: who, when, and why. The batch sends the other
 * shifts anyway, so these are the ones left to declare by hand.
 */
export const describeRefusedShifts = (refused: RefusedShift[], shifts: ListedShift[]): string[] =>
  refused.map(({ shyftId, errors }) => {
    const shift = shifts.find((listed) => `${listed.shyftId}` === `${shyftId}`);
    const label = shift
      ? `${shift.user.displayName} · ${moment.unix(shift.start).format('L HH:mm')}–${moment
          .unix(shift.end)
          .format('HH:mm')}`
      : `#${shyftId}`;

    return `${label}: ${errors.join(' ')}`;
  });
