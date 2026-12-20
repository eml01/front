import { IField } from './field.model';

type CodeType = 'qr-code' | 'bar-code';
export interface IAttribut {
  id?: string;
  comment?: string;
  name?: string;
  description?: string;
  fields: IField[];
  background?: string;
  color?: string;
  image?: string;
  lat?: number;
  lng?: number;
  codeType?: CodeType;
  code?: string;
  address?: string;
  pending?: boolean;
  users: string[];
}
