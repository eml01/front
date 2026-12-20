import { IScheduleClocking, IScheduleClockingBreak } from '@/types/schedule-clocking.model';
import { now } from '@/utils';
import moment from 'moment';

/** Total clocked duration (presence) in minutes: start -> end (or now if the clocking is ongoing). */
export const getClockingDurationMinutes = (clocking: IScheduleClocking, timezone?: string | null): number => {
  const end = moment(clocking.enddate || now(timezone));
  return Math.max(0, end.diff(moment(clocking.startdate), 'minutes'));
};

const getBreakMinutes = (clockingBreak: IScheduleClockingBreak, timezone?: string | null): number => {
  const start = moment(clockingBreak.startdate);
  const end = moment(clockingBreak.enddate || now(timezone));
  return Math.max(0, end.diff(start, 'minutes'));
};

/** Total break duration in minutes across every break (or now if a break is still ongoing). */
export const getClockingBreakMinutes = (clocking: IScheduleClocking, timezone?: string | null): number => {
  return (clocking.breaks || []).reduce((total, clockingBreak) => total + getBreakMinutes(clockingBreak, timezone), 0);
};

/**
 * Whether a single break is paid: the department "paid clocking breaks" setting
 * (`clockinParams.paidClockinBreak`) wins, otherwise the break's own `paid` flag.
 */
export const isBreakPaid = (clockingBreak: IScheduleClockingBreak, paidClockinBreak: boolean): boolean => {
  return paidClockinBreak || Number(clockingBreak.paid) === 1;
};

/** Unpaid break minutes: sum of the breaks that are not paid (a clocking can mix paid and unpaid breaks). */
export const getClockingUnpaidBreakMinutes = (
  clocking: IScheduleClocking,
  paidClockinBreak: boolean,
  timezone?: string | null,
): number => {
  return (clocking.breaks || []).reduce(
    (total, clockingBreak) =>
      isBreakPaid(clockingBreak, paidClockinBreak) ? total : total + getBreakMinutes(clockingBreak, timezone),
    0,
  );
};

/** Worked time in minutes = presence - unpaid break. */
export const getClockingWorkedMinutes = (
  clocking: IScheduleClocking,
  paidClockinBreak: boolean,
  timezone?: string | null,
): number => {
  return Math.max(
    0,
    getClockingDurationMinutes(clocking, timezone) -
      getClockingUnpaidBreakMinutes(clocking, paidClockinBreak, timezone),
  );
};

/** Sum of worked minutes across a set of clockings (e.g. a whole week). */
export const getWorkedMinutes = (
  clockings: IScheduleClocking[] | undefined,
  paidClockinBreak: boolean,
  timezone?: string | null,
): number => {
  return (clockings || []).reduce(
    (total, clocking) => total + getClockingWorkedMinutes(clocking, paidClockinBreak, timezone),
    0,
  );
};

export const getTotalBreakMinutes = (
  clockings: IScheduleClocking[] | undefined,
  timezone?: string | null,
): number => {
  return (clockings || []).reduce((total, clocking) => total + getClockingBreakMinutes(clocking, timezone), 0);
};
