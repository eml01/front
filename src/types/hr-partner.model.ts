import { IHrCode } from './hr-code.model';

export interface IHrPartner {
  id: string;
  name: string;
  codes: IHrCode[];
}
