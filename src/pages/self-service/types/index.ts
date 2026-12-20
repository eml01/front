import { Moment } from 'moment';

export type V4SelfServiceField = {
  id: string;
  value: string | null;
  required: boolean;
  disabled: boolean;
  order: number;
};

export type V4SelfServiceForm = {
  department: {
    company: string | null;
    picture: string | null;
    language: string | null;
  };
  show_email: boolean;
  fields: V4SelfServiceField[];
};

export type SelfServiceSubmitPayload = {
  email?: string;
  firstName: string;
  lastName: string;
  phone: string;
  iban?: string;
  nationalNumber?: string;
  nationality?: string;
  birthCountry?: string;
  birthPlace?: string;
  birthDate?: string;
  gender?: string;
};

export type SelfServiceFormValues = {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  nationalNumber?: string;
  iban?: string;
  nationality?: string;
  birthCountry?: string;
  birthPlace?: string;
  birthDate?: Moment | null;
  gender?: string;
};
