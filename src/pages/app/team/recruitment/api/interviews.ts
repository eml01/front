import recruitmentApi from '@/api/recruitment';
import { Interview, Paginated } from '@/pages/app/team/recruitment/types';
import {
  InterviewListResult,
  InterviewMutationResult,
  InterviewResource,
  InterviewWritePayload,
  ProposeInterviewPayload,
  RecruitmentInterviewer,
  WithMeta,
} from '../types/interviews';

export function asUtcIso(s: string): string;
export function asUtcIso(s: null): null;
export function asUtcIso(s: string | null): string | null;
export function asUtcIso(s: string | null): string | null {
  return s && !/[Zz]|[+-]\d{2}:?\d{2}$/.test(s) ? `${s}Z` : s;
}

export const mapInterview = (r: InterviewResource): Interview => {
  const cand = r.application?.candidate;
  return {
    id: r.id,
    applicationId: r.applicationId,
    candidateName: cand ? `${cand.firstName} ${cand.lastName}` : '',
    jobTitle: r.application?.job?.title ?? null,
    type: r.type,
    category: r.category ?? null,
    scheduledAt: asUtcIso(r.scheduledAt),
    durationMinutes: r.durationMinutes,
    location: r.location,
    videoLink: r.meetingUrl ?? r.videoLink ?? null,
    interviewers: (r.interviewers ?? []).map((iv) => ({
      userId: iv.userId ?? iv.user?.id ?? '',
      name: iv.name ?? iv.user?.name ?? '',
      isRequired: iv.isRequired,
    })),
    status: r.status,
    proposedSlots: (r.proposedSlots ?? []).map((s) => ({
      id: s.id,
      startsAt: asUtcIso(s.startsAt),
      durationMinutes: s.durationMinutes,
      order: s.order,
    })),
    selectedSlotId: r.selectedSlotId ?? null,
    publicToken: r.publicToken ?? null,
    intake: r.intake
      ? { id: r.intake.id, submittedAt: r.intake.submittedAt, hasSignedDocument: r.intake.hasSignedDocument }
      : null,
  };
};

type InterviewerListResource = {
  id: string;
  fullName?: string | null;
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
};

export const listInterviewers = async (departmentId: string): Promise<RecruitmentInterviewer[]> => {
  const { response } = await recruitmentApi<{ data: InterviewerListResource[] }>(`${departmentId}/interviewers`);
  return response.data.map((i) => ({
    id: i.id,
    name: i.fullName || i.name || [i.firstName, i.lastName].filter(Boolean).join(' ') || i.email || i.id,
  }));
};

export const listInterviews = async (
  departmentId: string,
  params: { perPage?: number; page?: number } = {},
): Promise<InterviewListResult> => {
  const q = new URLSearchParams();
  if (params.perPage) q.append('perPage', String(params.perPage));
  if (params.page) q.append('page', String(params.page));
  const qs = q.toString();
  const { response } = await recruitmentApi<Paginated<InterviewResource>>(
    `${departmentId}/interviews${qs ? `?${qs}` : ''}`,
  );
  return { interviews: response.data.map(mapInterview), meta: response.meta };
};

export const createInterview = async (
  departmentId: string,
  payload: InterviewWritePayload,
): Promise<InterviewMutationResult> => {
  const { response } = await recruitmentApi<WithMeta<InterviewResource>>(`${departmentId}/interviews`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return { interview: mapInterview(response.data), emailSent: !!response.meta?.emailSent };
};

export const deleteInterview = async (departmentId: string, interviewId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/interviews/${interviewId}`, { method: 'DELETE' });
};

export const resendInterviewEmail = async (departmentId: string, interviewId: string): Promise<boolean> => {
  const { response } = await recruitmentApi<{ emailSent: boolean }>(
    `${departmentId}/interviews/${interviewId}/resend-email`,
    { method: 'POST' },
  );
  return !!response.emailSent;
};

export const proposeInterview = async (
  departmentId: string,
  payload: ProposeInterviewPayload,
): Promise<InterviewMutationResult> => {
  const { response } = await recruitmentApi<WithMeta<InterviewResource>>(`${departmentId}/interviews/propose`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return { interview: mapInterview(response.data), emailSent: !!response.meta?.emailSent };
};

export const downloadInterviewDocument = async (departmentId: string, id: string): Promise<Blob> => {
  const { response } = await recruitmentApi<Blob>(`${departmentId}/interviews/${id}/document`, {
    responseType: 'blob',
  });
  return response;
};

export const updateInterview = async (
  departmentId: string,
  id: string,
  payload: Partial<InterviewWritePayload>,
): Promise<Interview> => {
  const { response } = await recruitmentApi<WithMeta<InterviewResource>>(`${departmentId}/interviews/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapInterview(response.data);
};

export const rescheduleInterview = async (
  departmentId: string,
  id: string,
  scheduledAt: string,
): Promise<InterviewMutationResult> => {
  const { response } = await recruitmentApi<WithMeta<InterviewResource>>(
    `${departmentId}/interviews/${id}/reschedule`,
    {
      method: 'PUT',
      body: JSON.stringify({ scheduledAt }),
    },
  );
  return { interview: mapInterview(response.data), emailSent: !!response.meta?.emailSent };
};

export const cancelInterview = async (departmentId: string, id: string, reason: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/interviews/${id}/cancel`, {
    method: 'PUT',
    body: JSON.stringify({ reason }),
  });
};
