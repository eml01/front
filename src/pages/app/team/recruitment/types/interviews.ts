import {
  Interview,
  InterviewCategory,
  InterviewStatus,
  InterviewType,
  Paginated,
} from '@/pages/app/team/recruitment/types';

export type InterviewSlotResource = {
  id: string;
  startsAt: string;
  durationMinutes: number;
  order: number;
};

export type InterviewResource = {
  id: string;
  applicationId: string;
  type: InterviewType;
  category?: InterviewCategory | null;
  scheduledAt: string | null;
  durationMinutes: number;
  location: string | null;
  videoLink?: string | null;
  meetingUrl?: string | null;
  status: InterviewStatus;
  cancellationReason: string | null;
  proposedSlots?: InterviewSlotResource[] | null;
  selectedSlotId?: string | null;
  publicToken?: string | null;
  intake?: { id: string; submittedAt: string | null; hasSignedDocument: boolean } | null;
  application?: {
    id: string;
    candidateId: string;
    jobId: string;
    candidate?: { id: string; firstName: string; lastName: string; email: string } | null;
    job?: { id: string; title: string; company?: string } | null;
  } | null;
  interviewers?: {
    id: string;
    userId?: string | null;
    name?: string | null;
    email?: string | null;
    isRequired: boolean;
    user?: { id: string; name: string } | null;
  }[];
};

export type WithMeta<T> = {
  data: T;
  meta?: { emailSent?: boolean };
};

export type InterviewListResult = {
  interviews: Interview[];
  meta: Paginated<InterviewResource>['meta'];
};

export type RecruitmentInterviewer = {
  id: string;
  name: string;
};

export type InterviewerInput = { userId?: string; name?: string; email?: string; isRequired?: boolean };

export type InterviewWritePayload = {
  applicationId: string;
  type: InterviewType;
  scheduledAt: string;
  durationMinutes?: number;
  location?: string | null;
  videoLink?: string | null;
  interviewerIds?: InterviewerInput[];
  replaceExisting?: boolean;
};

export type ProposeInterviewPayload = {
  applicationId: string;
  type: InterviewType;
  category: InterviewCategory;
  slots: string[];
  durationMinutes?: number;
  location?: string | null;
  videoLink?: string | null;
  interviewerIds?: InterviewerInput[];
};

export type InterviewMutationResult = {
  interview: Interview;
  emailSent: boolean;
};
