import recruitmentApi from '@/api/recruitment';
import { toQuery } from './query';
import {
  EmploymentType,
  Job,
  Paginated,
  Wrapped,
  toEmploymentType,
  toWorkMode,
} from '@/pages/app/team/recruitment/types';
import {
  BulkResult,
  JobListParams,
  JobListResult,
  JobResource,
  JobTranslationPayload,
  JobWritePayload,
} from '../types/jobs';

type JobBoardPostingResource = {
  channel: string;
  status: string;
  message?: string | null;
  publishedAt?: string | null;
};

const mapJob = (r: JobResource): Job => {
  const tr = r.translations?.[0];
  return {
    id: r.id,
    slug: tr?.slug ?? '',
    title: tr?.title ?? '',
    description: tr?.description ?? null,
    requirements: tr?.requirements ?? null,
    responsibilities: tr?.responsibilities ?? null,
    benefits: tr?.benefits ?? null,
    conclusion: tr?.conclusion ?? null,
    status: r.status,
    employmentTypes: (r.employmentTypes ?? []).map(toEmploymentType).filter((e): e is EmploymentType => e !== null),
    workMode: toWorkMode(r.workMode),
    salaryMin: r.salaryMin,
    salaryMax: r.salaryMax,
    currency: r.currency,
    languageId: tr?.languageId ?? null,
    pipelineId: r.pipelineId,
    workScheduleInfo: r.workScheduleInfo,
    boardChannels: r.boardChannels ?? [],
    notifyUserIds: r.notifyUserIds ?? [],
    boardPostings: (r.boardPostings ?? []).map((b: JobBoardPostingResource) => ({
      channel: b.channel,
      status: b.status,
      message: b.message ?? null,
      publishedAt: b.publishedAt ?? null,
    })),
    applicationsCount: r.applicationsCount,
    publicUrl: r.publicUrl,
    qrCode: r.qrCode ?? null,
    publishedAt: r.publishedAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    languages: (r.translations ?? [])
      .map((t) => t.language)
      .filter((l): l is NonNullable<typeof l> => !!l)
      .map((l) => ({ id: l.id, shortcode: l.shortcode, name: l.name })),
    translations: (r.translations ?? []).map((t) => ({
      languageId: t.languageId,
      shortcode: t.language?.shortcode ?? '',
      name: t.language?.name ?? '',
      title: t.title,
      description: t.description ?? null,
      requirements: t.requirements ?? null,
      responsibilities: t.responsibilities ?? null,
      benefits: t.benefits ?? null,
      conclusion: t.conclusion ?? null,
    })),
  };
};

export const listJobs = async (departmentId: string, params: JobListParams = {}): Promise<JobListResult> => {
  const { response } = await recruitmentApi<Paginated<JobResource>>(`${departmentId}/jobs${toQuery(params)}`);
  return { jobs: response.data.map(mapJob), meta: response.meta };
};

export const getJob = async (departmentId: string, jobId: string): Promise<Job> => {
  const { response } = await recruitmentApi<Wrapped<JobResource>>(`${departmentId}/jobs/${jobId}`);
  return mapJob(response.data);
};

export const createJob = async (departmentId: string, payload: JobWritePayload): Promise<Job> => {
  const { response } = await recruitmentApi<Wrapped<JobResource>>(`${departmentId}/jobs`, {
    method: 'POST',
    body: JSON.stringify({ departmentId, ...payload }),
  });
  return mapJob(response.data);
};

export const updateJob = async (
  departmentId: string,
  jobId: string,
  payload: Partial<JobWritePayload>,
): Promise<Job> => {
  const { response } = await recruitmentApi<Wrapped<JobResource>>(`${departmentId}/jobs/${jobId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapJob(response.data);
};

export const deleteJob = async (departmentId: string, jobId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/jobs/${jobId}`, { method: 'DELETE' });
};

export const createJobTranslation = async (
  departmentId: string,
  jobId: string,
  payload: JobTranslationPayload,
): Promise<void> => {
  await recruitmentApi<Wrapped<JobResource>>(`${departmentId}/jobs/${jobId}/translations`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const publishJob = async (departmentId: string, jobId: string): Promise<Job> => {
  const { response } = await recruitmentApi<Wrapped<JobResource>>(`${departmentId}/jobs/${jobId}/publish`, {
    method: 'POST',
  });
  return mapJob(response.data);
};

export const closeJob = async (departmentId: string, jobId: string): Promise<Job> => {
  const { response } = await recruitmentApi<Wrapped<JobResource>>(`${departmentId}/jobs/${jobId}/close`, {
    method: 'POST',
  });
  return mapJob(response.data);
};

const bulk = (action: 'bulk-publish' | 'bulk-close' | 'bulk-delete') => async (
  departmentId: string,
  jobIds: string[],
): Promise<BulkResult> => {
  const { response } = await recruitmentApi<BulkResult>(`${departmentId}/jobs/${action}`, {
    method: 'POST',
    body: JSON.stringify({ jobIds }),
  });
  return response;
};

/**
 * The printable poster or full job ad, rendered as a PDF by the API. The page
 * used to open a print dialog instead, which clients read as "I cannot
 * download it".
 */
export const fetchJobDocument = async (
  departmentId: string,
  jobId: string,
  format: 'poster' | 'ad',
  lang?: string,
): Promise<{ blob: Blob; filename: string }> => {
  const langParam = lang ? `&lang=${encodeURIComponent(lang)}` : '';
  const { response, headers } = await recruitmentApi<Blob>(
    `${departmentId}/jobs/${jobId}/document?format=${format}${langParam}`,
    { responseType: 'blob' },
  );
  const disposition = headers.get('Content-Disposition') ?? '';
  const match = /filename="?([^"]+)"?/.exec(disposition);
  return { blob: response, filename: match?.[1] ?? `job-${format}.pdf` };
};

export const bulkPublishJobs = bulk('bulk-publish');
export const bulkCloseJobs = bulk('bulk-close');
export const bulkDeleteJobs = bulk('bulk-delete');
