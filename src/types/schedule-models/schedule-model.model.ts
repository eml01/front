import { IScheduleModelWeek } from './week.model';

export interface IScheduleModel {
  id: string;
  name: string;
  weeks?: IScheduleModelWeek[];
}
