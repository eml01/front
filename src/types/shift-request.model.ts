import { IShift } from '@/types/shift.model';
import { IUser } from './user.model';

export interface IShiftRequest {
  id?: string;
  requestType?: string;
  dayoffType?: string | null;
  status?: string;
  shift?: IShift;
  reason?: string;
  comment?: string;
  created?: number;
  processed?: number;
  transfered: IUser;
  files: string[];
}
