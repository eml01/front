import { EmploymentType, JobTemplate, Paginated, WorkMode } from '@/pages/app/team/recruitment/types';

export type TemplateTranslation = {
  id: string;
  languageId: string;
  title: string;
  description: string | null;
  requirements: string | null;
  responsibilities: string | null;
  benefits: string | null;
  conclusion: string | null;
};

export type JobTemplateResource = {
  id: string;
  name: string;
  employmentTypes: EmploymentType[];
  workMode: WorkMode;
  defaultPipelineId: string | null;
  isActive: boolean;
  isGlobal: boolean;
  jobsCount: number;
  createdAt: string;
  translations?: TemplateTranslation[];
};

export type TemplateListParams = {
  search?: string;
  isActive?: boolean;
  perPage?: number;
  page?: number;
};

export type TemplateListResult = {
  templates: JobTemplate[];
  meta: Paginated<JobTemplateResource>['meta'];
};

export type TemplateWritePayload = {
  name: string;
  employmentTypes?: EmploymentType[];
  workMode?: WorkMode;
  defaultPipelineId?: string | null;
  isActive?: boolean;
  isGlobal?: boolean;
};

export type TemplateTranslationPayload = {
  languageId: string;
  title: string;
  description?: string | null;
  requirements?: string | null;
  responsibilities?: string | null;
  benefits?: string | null;
  conclusion?: string | null;
};
