import { IUserStatus } from './user-status.model';

export interface IHrRule {
  id: string;
  hr_timesheet_code_id: string;
  type: string;
  statuses: string[];
  start_time: string;
  end_time: string;
  days: string[];
  overhours_type: 'day' | 'month' | null;
  overhours_direction: 'up' | 'down' | null;
  holiday: boolean;
  override_default_code: boolean;
  subtract_default_code: boolean;
  add_default_code: boolean;
  stop: boolean;
  overnight: boolean;
  regime: 'FULL' | 'PART' | null;
  position: number;
}
