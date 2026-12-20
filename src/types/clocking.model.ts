import { IAttribut } from '@/types/attribut.model';
import { ISection } from '@/types/section.model';
import { ITask } from '@/types/task.model';
import { ILocation } from './location.model';
import { ISkill } from './skill.model';

export interface IClockingPause {
  start?: number;
  start_latitude?: number;
  start_longitude?: number;
  end_latitude?: number;
  end_longitude?: number;
  end?: number;
  duration?: number;
  paid?: boolean;
}

export interface IClockingTask extends ITask {
  task?: ITask;
  flow?: boolean;
}

interface IClockingLog {
  id: string;
  name: string;
  start: number;
  comment: string;
  details: string[];
}
export interface IClocking {
  id?: string;
  shiftId?: string;
  displayName?: string;
  userRecordId?: string;
  checkIn?: {
    start?: number;
    location?: ILocation;
    origin?: string;
    // comment?: string;
  };
  checkOut?: {
    end?: number;
    location?: ILocation;
    origin?: string;
    // comment?: string;
  };
  comment?: string;
  tasks?: IClockingTask[];
  pauses?: IClockingPause[];
  pictures?: string[];
  posPictures?: {
    id?: string;
    uri?: string;
    action?: string;
    start?: number;
  }[];
  tools?: {
    id?: string;
    name?: string;
    quantity?: number;
  }[];
  logs?: IClockingLog[];
  section?: ISection;
  attributes?: IAttribut[];
  hr_code?: string;
  skills: ISkill[];
}
