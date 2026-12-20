import { IShift } from '../shift.model';

export interface IScheduleModelDay {
  index: number;
  shifts: IShift[];
}
