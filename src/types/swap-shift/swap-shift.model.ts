import { IShift } from '../shift.model';
import { ISwapShiftUser } from './user.model';

export interface ISwapShift {
  shift: IShift;
  swapShift: {
    id: string;
    shift_id: string;
    created_at: string;
    reason: string;
    active: boolean;
    accepted_at: string;
    deleted_at: string;
    profile: {
      name: string | null;
      first_name: string;
      last_name: string;
      record_id: string;
    };
    users: ISwapShiftUser[];
  };
}
