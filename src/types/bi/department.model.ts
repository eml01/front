import { IBiAttribute } from './attribute.model';
import { IBiCategory } from './category.model';
import { IBiSection } from './section.model';
import { IBiSkill } from './skill.model';
import { IBiUser } from './user.model';

export interface IBiDepartment {
  id: string;
  shortcode: string;
  name: string;
  schedule: {
    end_hour: number;
    start_hour: number;
    target_fri: number;
    target_mon: number;
    target_sat: number;
    target_sun: number;
    target_thu: number;
    target_tue: number;
    target_wed: number;
  };
  users: IBiUser[];
  sections?: IBiSection[];
  categories?: IBiCategory[];
  skills?: IBiSkill[];
  attributes?: IBiAttribute[];
  turnover: number | null;
}
