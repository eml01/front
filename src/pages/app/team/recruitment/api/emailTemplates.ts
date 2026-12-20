import recruitmentApi from '@/api/recruitment';
import { toQuery } from './query';
import { EmailTemplate, EmailTemplateTranslation, Wrapped, Paginated } from '@/pages/app/team/recruitment/types';
import {
  EmailTemplateListParams,
  EmailTemplateListResult,
  EmailTemplateResource,
  EmailTemplateWritePayload,
  TranslationResource,
  TranslationWritePayload,
} from '../types/emailTemplates';

const mapTranslation = (r: TranslationResource): EmailTemplateTranslation => ({
  id: r.id,
  languageId: r.languageId,
  shortcode: r.language?.shortcode ?? '',
  name: r.language?.name ?? '',
  subject: r.subject,
  bodyHtml: r.bodyHtml,
  bodyText: r.bodyText ?? null,
});

const mapTemplate = (r: EmailTemplateResource): EmailTemplate => ({
  id: r.id ?? null,
  name: r.name,
  type: r.type,
  subject: r.subject,
  bodyHtml: r.bodyHtml,
  bodyText: r.bodyText ?? null,
  logoUrl: r.logoUrl,
  primaryColor: r.primaryColor,
  secondaryColor: r.secondaryColor,
  isActive: r.isActive,
  createdAt: r.createdAt,
  translations: (r.translations ?? []).map(mapTranslation),
});

export const listEmailTemplates = async (
  departmentId: string,
  params: EmailTemplateListParams = {},
): Promise<EmailTemplateListResult> => {
  const { response } = await recruitmentApi<Paginated<EmailTemplateResource>>(
    `${departmentId}/email-templates${toQuery(params)}`,
  );
  return { templates: response.data.map(mapTemplate), meta: response.meta };
};

export const getEmailTemplate = async (departmentId: string, id: string): Promise<EmailTemplate> => {
  const { response } = await recruitmentApi<Wrapped<EmailTemplateResource>>(`${departmentId}/email-templates/${id}`);
  return mapTemplate(response.data);
};

export const createEmailTemplate = async (
  departmentId: string,
  payload: EmailTemplateWritePayload,
): Promise<EmailTemplate> => {
  const { response } = await recruitmentApi<Wrapped<EmailTemplateResource>>(`${departmentId}/email-templates`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapTemplate(response.data);
};

export const updateEmailTemplate = async (
  departmentId: string,
  id: string,
  payload: Partial<EmailTemplateWritePayload>,
): Promise<EmailTemplate> => {
  const { response } = await recruitmentApi<Wrapped<EmailTemplateResource>>(`${departmentId}/email-templates/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapTemplate(response.data);
};

export const deleteEmailTemplate = async (departmentId: string, id: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/email-templates/${id}`, { method: 'DELETE' });
};

export const createTemplateTranslation = async (
  departmentId: string,
  templateId: string,
  payload: TranslationWritePayload,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/email-templates/${templateId}/translations`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const updateTemplateTranslation = async (
  departmentId: string,
  templateId: string,
  translationId: string,
  payload: Partial<TranslationWritePayload>,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/email-templates/${templateId}/translations/${translationId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
};

export const deleteTemplateTranslation = async (
  departmentId: string,
  templateId: string,
  translationId: string,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/email-templates/${templateId}/translations/${translationId}`, {
    method: 'DELETE',
  });
};
