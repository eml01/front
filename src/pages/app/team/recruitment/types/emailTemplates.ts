import { EmailTemplate, EmailTemplateType, LanguageRef, Paginated } from '@/pages/app/team/recruitment/types';

export type TranslationResource = {
  id: string;
  languageId: string;
  subject: string;
  bodyHtml: string;
  bodyText: string | null;
  language?: LanguageRef | null;
};

export type EmailTemplateResource = {
  id: string | null;
  name: string;
  type: EmailTemplateType;
  subject: string;
  bodyHtml: string;
  bodyText: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  isActive: boolean;
  createdAt: string;
  translations?: TranslationResource[];
};

export type EmailTemplateListParams = {
  search?: string;
  type?: EmailTemplateType;
  isActive?: boolean;
  perPage?: number;
  page?: number;
};

export type EmailTemplateListResult = {
  templates: EmailTemplate[];
  meta: Paginated<EmailTemplateResource>['meta'];
};

export type EmailTemplateWritePayload = {
  name: string;
  type: EmailTemplateType;
  subject: string;
  bodyHtml: string;
  bodyText?: string | null;
  logoUrl?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  isActive?: boolean;
};

export type TranslationWritePayload = {
  languageId: string;
  subject: string;
  bodyHtml: string;
  bodyText?: string | null;
};
