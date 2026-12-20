import { IScheduleModelDay } from './day.model';

export interface IScheduleModelWeek {
  id: string;
  week_number: number;
  start: string;
  end: string;
  days: IScheduleModelDay[];
  totalMinutes: number;
}
