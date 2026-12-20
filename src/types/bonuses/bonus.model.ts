import { IBonusTemplate } from './bonus-template.model';

export interface IUserBonus {
  id?: string;
  ressource_record_id?: string;
  hr_history_id?: string;
  bonnus_template_id?: string;
  amount?: string;
  date?: string;
  template?: IBonusTemplate | null;
}
