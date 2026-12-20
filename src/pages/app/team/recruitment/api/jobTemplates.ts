import recruitmentApi from '@/api/recruitment';
import { toQuery } from './query';
import { JobTemplate, Paginated, Wrapped } from '@/pages/app/team/recruitment/types';
import {
  JobTemplateResource,
  TemplateListParams,
  TemplateListResult,
  TemplateTranslationPayload,
  TemplateWritePayload,
} from '../types/jobTemplates';

const mapTemplate = (r: JobTemplateResource): JobTemplate => {
  const tr = r.translations?.[0];
  return {
    id: r.id,
    name: r.name,
    translationId: tr?.id ?? null,
    languageId: tr?.languageId ?? null,
    title: tr?.title ?? '',
    description: tr?.description ?? null,
    requirements: tr?.requirements ?? null,
    responsibilities: tr?.responsibilities ?? null,
    benefits: tr?.benefits ?? null,
    conclusion: tr?.conclusion ?? null,
    employmentTypes: r.employmentTypes ?? [],
    workMode: r.workMode,
    defaultPipelineId: r.defaultPipelineId,
    isActive: r.isActive,
    isGlobal: r.isGlobal,
    jobsCount: r.jobsCount,
    createdAt: r.createdAt,
  };
};

export const listJobTemplates = async (
  departmentId: string,
  params: TemplateListParams = {},
): Promise<TemplateListResult> => {
  const { response } = await recruitmentApi<Paginated<JobTemplateResource>>(
    `${departmentId}/job-templates${toQuery(params)}`,
  );
  return { templates: response.data.map(mapTemplate), meta: response.meta };
};

export const createTemplate = async (departmentId: string, payload: TemplateWritePayload): Promise<JobTemplate> => {
  const { response } = await recruitmentApi<Wrapped<JobTemplateResource>>(`${departmentId}/job-templates`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapTemplate(response.data);
};

export const updateTemplate = async (
  departmentId: string,
  id: string,
  payload: Partial<TemplateWritePayload>,
): Promise<JobTemplate> => {
  const { response } = await recruitmentApi<Wrapped<JobTemplateResource>>(`${departmentId}/job-templates/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapTemplate(response.data);
};

export const deleteTemplate = async (departmentId: string, id: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/job-templates/${id}`, { method: 'DELETE' });
};

export const duplicateTemplate = async (departmentId: string, id: string): Promise<JobTemplate> => {
  const { response } = await recruitmentApi<Wrapped<JobTemplateResource>>(
    `${departmentId}/job-templates/${id}/duplicate`,
    { method: 'POST' },
  );
  return mapTemplate(response.data);
};

export const getTemplate = async (departmentId: string, id: string): Promise<JobTemplate> => {
  const { response } = await recruitmentApi<Wrapped<JobTemplateResource>>(`${departmentId}/job-templates/${id}`);
  return mapTemplate(response.data);
};

export const createTemplateTranslation = async (
  departmentId: string,
  templateId: string,
  payload: TemplateTranslationPayload,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/job-templates/${templateId}/translations`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const updateTemplateTranslation = async (
  departmentId: string,
  templateId: string,
  translationId: string,
  payload: Partial<TemplateTranslationPayload>,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/job-templates/${templateId}/translations/${translationId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
};

export const createJobFromTemplate = async (departmentId: string, templateId: string): Promise<string> => {
  const { response } = await recruitmentApi<Wrapped<{ id: string }>>(
    `${departmentId}/jobs/from-template/${templateId}`,
    { method: 'POST', body: JSON.stringify({}) },
  );
  return response.data.id;
};
