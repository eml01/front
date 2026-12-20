import { EmploymentType, Job, JobStatus, LanguageRef, Paginated, WorkMode } from '@/pages/app/team/recruitment/types';

export type JobTranslation = {
  id: string;
  languageId: string;
  language: LanguageRef | null;
  title: string;
  slug: string;
  description: string | null;
  responsibilities: string | null;
  requirements: string | null;
  benefits: string | null;
  conclusion: string | null;
};

export type JobResource = {
  id: string;
  departmentId: string;
  status: JobStatus;
  employmentTypes: string[];
  workMode: string;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  workScheduleInfo: string | null;
  publishedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  pipelineId: string;
  pipeline: { id: string; name: string } | null;
  translations: JobTranslation[];
  applicationsCount: number;
  publicUrl: string;
  qrCode: { id: string; slug: string; label: string; isActive: boolean; publicUrl: string } | null;
  notifyUserIds?: string[];
};

export type JobListParams = {
  search?: string;
  status?: JobStatus;
  employmentType?: EmploymentType;
  workMode?: WorkMode;
  perPage?: number;
  page?: number;
};

export type JobListResult = {
  jobs: Job[];
  meta: Paginated<JobResource>['meta'];
};

export type JobWritePayload = {
  languageId: string;
  title: string;
  description: string;
  requirements: string;
  responsibilities?: string | null;
  benefits?: string | null;
  conclusion?: string | null;
  employmentTypes: EmploymentType[];
  workMode: WorkMode;
  currency: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  workScheduleInfo?: string | null;
  pipelineId?: string;
  boardChannels?: string[];
  notifyUserIds?: number[];
};

export type JobTranslationPayload = {
  languageId: string;
  title: string;
  description: string;
  requirements?: string | null;
  responsibilities?: string | null;
  benefits?: string | null;
  conclusion?: string | null;
};

export type BulkResult = {
  message: string;
  count: number;
};

export type JobContentValues = {
  description: string;
  requirements: string;
  responsibilities: string;
  benefits: string;
  conclusion: string;
};

export type LangContent = {
  title: string;
  description: string;
  requirements: string;
  responsibilities: string;
  benefits: string;
  conclusion: string;
};

export type JobContentSource = {
  description?: string | null;
  requirements?: string | null;
  responsibilities?: string | null;
  benefits?: string | null;
  conclusion?: string | null;
};

/** Which printable document the API should render for a job. */
export type JobDocumentFormat = 'poster' | 'ad';
