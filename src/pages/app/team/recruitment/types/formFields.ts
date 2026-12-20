import { FormFieldType } from '@/pages/app/team/recruitment/types';

export type FormFieldOptionResource = {
  id: string;
  label: string;
  value: string;
  order: number;
};

export type FormFieldResource = {
  id: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  departmentId: string;
  jobId: string | null;
  sectionId: string | null;
  countryCode: string | null;
  name: string;
  label: string;
  placeholder: string | null;
  helpText: string | null;
  type: FormFieldType | 'select';
  isRequired: boolean;
  isVisible: boolean;
  order: number;
  options: FormFieldOptionResource[] | null;
  translations?: { languageId: string; label: string }[] | null;
};

export type FormFieldWritePayload = {
  name?: string;
  label: string;
  type: FormFieldType;
  order: number;
  isRequired?: boolean;
  isVisible?: boolean;
  options?: { label: string; value: string; order: number }[];
};

export type FormFieldTranslationResource = {
  id: string;
  formFieldId: string;
  languageId: string;
  label: string;
  placeholder: string | null;
  helpText: string | null;
};

export type FieldTranslationWritePayload = {
  languageId: string;
  label: string;
  placeholder?: string | null;
  helpText?: string | null;
};

export type LangCode = 'en' | 'fr' | 'nl' | 'es';

export type Suggestion = {
  name: string;
  type: FormFieldType;
  labels: Record<LangCode, string>;
  options?: string[];
};
