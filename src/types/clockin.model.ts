import { ILocation } from './location.model';
import { IShift } from '@/types/shift.model';
interface IClockinPause {
  start?: number;
  end?: number;
  duration?: number;
  paid?: boolean;
}
interface IClockinPosition {
  start?: ILocation;
  end?: ILocation;
}

export interface IClockin extends IShift {
  pauses: IClockinPause[];
  position: IClockinPosition;
}
