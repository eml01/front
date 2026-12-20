import { IUserStatus } from './user-status.model';
export interface IWeeklySchedule {
  id?: string;
  name?: string;
  recipients?: string;
  userCategories?: IUserStatus[];
  freeshifts?: boolean;
}
