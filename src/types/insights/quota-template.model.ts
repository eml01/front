import { IQuotaTemplateDetail } from './quota-template-detail.model';

export interface IQuotaTemplate {
  id: string;
  department_id: string;
  name: string;
  default: boolean;
  details: IQuotaTemplateDetail[];
}
