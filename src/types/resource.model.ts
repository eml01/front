import { IField } from './field.model';
import { IAttribut } from './attribut.model';

export interface IResource {
  id?: string;
  name?: string;
  attributes?: IAttribut[];
  fields?: IField[];
  resourceType?: string;
  pending?: boolean;
}
