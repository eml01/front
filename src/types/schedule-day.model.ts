import { ITotalRole } from '@/pages/app/hours/manage/daily';
import { IProductivityIndex } from './productivity-index.model';

export interface IScheduleDay {
  date_string: string;
  date: number;
  target: { hoursInMinute?: number; budget?: number; headCount?: number };
  budget?: number;
  headCount?: number;
  hoursInMinute?: number;
  totalHoursInMinute?: number;
  publicHoliday?: string;
  /** Journee figee par le verrou de paie pour ce lecteur. */
  payrollLocked?: boolean;
  totalsByUserCategory?: ITotalRole[];
  differences?: {
    added?: { count: number; from: string; to: string }[];
    missing?: { count: number; from: string; to: string }[];
  };
  productivityIndex?: IProductivityIndex;
  productivityIndexReal?: IProductivityIndex;
  dayWeek?: string;
}
