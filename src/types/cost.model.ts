import { ICostFormatType } from './cost-format.model';
import { ICostStatus } from './cost-status.model';

export interface ICost {
  id: string;
  account_id: string;
  department_id: string;
  name: string;
  color: string;
  format: ICostFormatType;
  mandatory: boolean;
  active: boolean;
  statuses: ICostStatus[];
}
