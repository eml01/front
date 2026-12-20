import { IHrFieldOption } from './hr-field-option.mode';

export interface IHrField {
  id: number;
  mandatory: boolean;
  name: string;
  options: IHrFieldOption[];
  type: string;
}
