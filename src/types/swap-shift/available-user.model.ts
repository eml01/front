import { ISection } from '../section.model';
import { ISkill } from '../skill.model';

export interface IAvailableUser {
  defaultHours: number;
  displayName: string;
  mainId: string;
  maxTrimesterMinutes: number | null;
  maxWeekMinutes: number | null;
  package: boolean;
  recordId: string;
  sections: ISection[];
  skills: ISkill[];
  totalTrimesterMinutes: number | null;
  totalWeekMinutes: number | null;
}
