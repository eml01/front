import { IBiShift } from './shift.model';

export interface IBiUser {
  id: string;
  main_id: string;
  first_name: string;
  last_name: string;
  name: string;
  hours_per_week: number;
  days_per_week: number;
  user_price: number | null;
  user_type: string;
  shifts?: IBiShift[];
}
