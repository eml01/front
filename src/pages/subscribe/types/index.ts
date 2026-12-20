import { IField } from '@/types/field.model';

export type SubscriptionConfig = {
  id: string;
  shortCode?: string;
  company?: string;
  lang: string | null;
  picturePath?: string;
  title?: string;
  subtitle?: string;
  content?: string;
  fields?: IField[];
  meta?: {
    [key: string]: {
      id?: string;
      name?: string;
    }[];
  };
}

export type CreateSubscriptionPayload = {
  departmentId?: number;
  fields: {
    email?: string;
    custom_fields?: { [id: string]: unknown };
    [fieldId: string]: unknown;
  };
}
