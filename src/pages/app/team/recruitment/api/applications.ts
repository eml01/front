import api from '@/api';
import recruitmentApi from '@/api/recruitment';
import moment from 'moment';
import { asUtcIso } from './interviews';
import { toQuery } from './query';
import {
  ActivityLogItem,
  Application,
  ApplicationAnswer,
  ApplicationDocument,
  ApplicationProfile,
  EmailHistoryItem,
  Interview,
  InterviewCategory,
  InterviewSummary,
  InterviewType,
  Note,
  Paginated,
  PipelineStage,
  Reference,
  ReferenceStatus,
  Scorecard,
  StageHistoryItem,
  toEmploymentType,
  toRecommendation,
  Wrapped,
} from '@/pages/app/team/recruitment/types';
import {
  ApplicationListParams,
  ApplicationListResult,
  ApplicationResource,
  ManualApplicationPayload,
  MoveToStagePayload,
  NotePayload,
  PendingCollaboratorPayload,
  PendingCollaboratorResult,
  ProfileResource,
  ReferenceUpdatePayload,
  ReferenceWritePayload,
  SendEmailPayload,
} from '../types/applications';

const mapApplication = (r: ApplicationResource): Application => ({
  id: r.id,
  candidateId: r.candidateId,
  jobId: r.jobId,
  jobTitle: r.job?.title ?? '',
  source: r.source,
  sourceDetail: r.sourceDetail,
  employmentType: toEmploymentType(r.employmentType),
  message: r.message ?? null,
  interviewAvailability: r.interviewAvailability ?? null,
  pipelineStageId: r.pipelineStageId,
  subStatus: r.subStatus,
  appliedAt: r.appliedAt,
  movedToStageAt: r.movedToStageAt,
  hiredAt: r.hiredAt,
  rejectedAt: r.rejectedAt,
  archivedAt: r.archivedAt ?? null,
  employeeRecordId: r.employeeRecordId ?? null,
  rejectionReason: r.rejectionReason,
  interviewStatus: r.interviewStatus ?? null,
  interview: r.interview
    ? {
        ...r.interview,
        at: asUtcIso(r.interview.at ?? null),
        type: r.interview.type ?? null,
        category: r.interview.category ?? null,
      }
    : null,
  candidateDetails: {
    id: r.candidate?.id ?? r.candidateId,
    firstName: r.candidate?.firstName ?? '',
    lastName: r.candidate?.lastName ?? '',
    email: r.candidate?.email ?? '',
    phone: r.candidate?.phone ?? null,
    consentApplicationProcessing: r.candidate?.consentApplication ?? false,
    consentTalentPool: r.candidate?.consentTalentPool ?? false,
    availability: r.candidate?.availability ?? null,
    attachments: r.candidate?.attachments ?? null,
  },
  stage: r.pipelineStage
    ? {
        id: r.pipelineStage.id,
        name: r.pipelineStage.name,
        color: r.pipelineStage.color,
        order: r.pipelineStage.order ?? 0,
        type: r.pipelineStage.type ?? 'none',
        isHired: r.pipelineStage.isHired ?? r.pipelineStage.type === 'hired',
        isRejected: r.pipelineStage.isRejected ?? r.pipelineStage.type === 'rejected',
      }
    : null,
});

export const listApplications = async (
  departmentId: string,
  params: ApplicationListParams = {},
): Promise<ApplicationListResult> => {
  const { response } = await recruitmentApi<Paginated<ApplicationResource>>(
    `${departmentId}/applications${toQuery(params)}`,
  );
  return { applications: response.data.map(mapApplication), meta: response.meta };
};

/**
 * A candidate the recruiter enters themselves: someone who applied by email,
 * or handed in a CV at the counter. Lands on the job's entry stage like any
 * other application.
 */
export const createApplication = async (
  departmentId: string,
  payload: ManualApplicationPayload,
): Promise<Application> => {
  const { response } = await recruitmentApi<Wrapped<ApplicationResource>>(`${departmentId}/applications`, {
    method: 'POST',
    body: JSON.stringify({ departmentId, ...payload }),
  });
  return mapApplication(response.data);
};

const REFERENCE_STATUSES: ReferenceStatus[] = ['pending', 'contacted', 'completed', 'declined'];
const toReferenceStatus = (v: string | null | undefined): ReferenceStatus =>
  REFERENCE_STATUSES.includes(v as ReferenceStatus) ? (v as ReferenceStatus) : 'pending';

type LiveInterviewSource = {
  id?: string;
  status?: string | null;
  type?: InterviewType | null;
  category?: InterviewCategory | null;
  scheduledAt?: string | null;
  durationMinutes?: number | null;
  proposedSlots?: { startsAt?: string | null }[] | null;
};

// Same rule as the API: a confirmed meeting still ahead wins over slots the
// candidate has not picked from yet.
const liveInterviewOf = (interviews: LiveInterviewSource[]): InterviewSummary | null => {
  const confirmed = interviews.find(
    (i) =>
      (i.status === 'confirmed' || i.status === 'scheduled') &&
      (!i.scheduledAt || moment(asUtcIso(i.scheduledAt)).isSameOrAfter(moment())),
  );
  const chosen =
    confirmed ??
    interviews.find((i) => i.status === 'proposed') ??
    // Nothing planned any more: the last cancellation is the story.
    [...interviews].reverse().find((i) => i.status === 'cancelled');
  if (!chosen) return null;

  const slots = (chosen.proposedSlots ?? [])
    .map((slot) => slot.startsAt)
    .filter(Boolean)
    .sort();

  return {
    id: chosen.id ?? '',
    // eslint-disable-next-line no-nested-ternary
    status: confirmed ? 'confirmed' : chosen.status === 'cancelled' ? 'cancelled' : 'proposed',
    type: chosen.type ?? null,
    category: chosen.category ?? null,
    at: asUtcIso(chosen.scheduledAt ?? slots[0] ?? null),
    durationMinutes: chosen.durationMinutes ?? null,
    slotCount: slots.length,
  };
};

const mapProfile = (r: ProfileResource): ApplicationProfile => {
  const [firstName, ...rest] = (r.candidateName ?? '').split(' ');
  const profileInterview = liveInterviewOf((r.interviews ?? []) as LiveInterviewSource[]);
  return {
    id: r.id,
    candidateId: r.candidateId,
    jobId: r.jobId,
    jobTitle: r.jobTitle,
    source: r.source,
    sourceDetail: r.sourceDetail ?? null,
    employmentType: toEmploymentType(r.employmentType),
    message: r.message ?? null,
    interviewAvailability: r.interviewAvailability ?? null,
    pipelineStageId: r.currentStageId,
    subStatus: null,
    appliedAt: r.appliedAt,
    movedToStageAt: null,
    hiredAt: r.hiredAt,
    rejectedAt: r.rejectedAt,
    archivedAt: r.archivedAt ?? null,
    employeeRecordId: r.employeeRecordId ?? null,
    rejectionReason: r.rejectionReason,
    // The profile carries the interviews themselves, so the marker the cards
    // show is read straight from them rather than from a count.
    interviewStatus: profileInterview?.status ?? null,
    interview: profileInterview,
    candidateDetails: {
      id: r.candidateId,
      firstName: r.candidateDetails?.firstName ?? firstName ?? '',
      lastName: r.candidateDetails?.lastName ?? rest.join(' '),
      email: r.candidateEmail,
      phone: r.candidatePhone,
      consentApplicationProcessing: r.candidateDetails?.consentApplication ?? false,
      consentTalentPool: r.candidateDetails?.consentTalentPool ?? false,
      dateOfBirth: r.candidateDetails?.dateOfBirth ?? null,
      address: r.candidateDetails?.address ?? null,
      city: r.candidateDetails?.city ?? null,
      zip: r.candidateDetails?.zip ?? null,
      country: r.candidateDetails?.country ?? null,
      languagePreference: r.candidateDetails?.languagePreference ?? null,
      spokenLanguages: r.candidateDetails?.spokenLanguages ?? null,
      availability: r.candidateDetails?.availability ?? null,
      niss: r.candidateDetails?.niss ?? null,
    },
    stageHistory: (r.history ?? []).map(
      (h): StageHistoryItem => ({
        id: h.id,
        fromStageId: h.fromStage?.id ?? null,
        toStageId: h.toStage?.id ?? h.toStageId ?? '',
        toStageName: h.toStage?.name ?? h.toStageName ?? '',
        movedByName: h.movedBy?.email ?? h.movedByName ?? null,
        notes: h.notes ?? null,
        createdAt: h.movedAt ?? h.createdAt ?? '',
      }),
    ),
    documents: (r.documents ?? []).map(
      (d): ApplicationDocument => ({
        id: d.id,
        name: d.fileName ?? d.name ?? '',
        type: d.type ?? '',
        mimeType: d.mimeType ?? '',
        url: d.url ?? '',
        uploadedAt: d.createdAt ?? d.uploadedAt ?? '',
        applicationId: d.applicationId ?? null,
        applicationJobTitle: d.applicationJobTitle ?? null,
        applicationAppliedAt: d.applicationAppliedAt ?? null,
        previewUrl: d.previewUrl ?? null,
        isCurrentApplication: d.isCurrentApplication ?? false,
      }),
    ),
    answers: (r.answers ?? []).map(
      (a): ApplicationAnswer => ({
        fieldId: a.fieldId ?? a.formFieldId ?? '',
        label: a.fieldLabel ?? a.label ?? '',
        value: a.answer ?? a.value ?? null,
        displayValue: a.answerDisplay ?? null,
      }),
    ),
    interviews: (r.interviews ?? []).map(
      (i): Interview => ({
        id: i.id,
        applicationId: i.applicationId ?? r.id,
        candidateName: r.candidateName,
        type: i.type,
        category: i.category ?? null,
        scheduledAt: asUtcIso(i.scheduledAt),
        durationMinutes: i.durationMinutes ?? 60,
        location: i.location ?? null,
        videoLink: i.meetingUrl ?? i.videoLink ?? null,
        interviewers: (i.interviewers ?? []).map((iv) => ({
          userId: iv.userId ?? iv.user?.id ?? '',
          name: iv.user?.name ?? iv.name ?? '',
          isRequired: iv.isRequired ?? false,
        })),
        status: i.status,
        proposedSlots: (i.proposedSlots ?? []).map((s) => ({
          id: s.id,
          startsAt: asUtcIso(s.startsAt),
          durationMinutes: s.durationMinutes,
          order: s.order,
        })),
        selectedSlotId: i.selectedSlotId ?? null,
        publicToken: i.publicToken ?? null,
        intake: i.intake
          ? { id: i.intake.id, submittedAt: i.intake.submittedAt, hasSignedDocument: i.intake.hasSignedDocument }
          : null,
      }),
    ),
    notes: (r.notes ?? []).map(
      (n): Note => ({
        id: n.id,
        body: n.content ?? n.body ?? '',
        authorName: n.authorName ?? '',
        createdAt: n.createdAt ?? '',
      }),
    ),
    scorecards: (r.scorecards ?? []).map(
      (s): Scorecard => ({
        id: s.id,
        applicationId: s.applicationId ?? r.id,
        userName: s.userName ?? s.interviewerName ?? '',
        ratings: (s.ratings ?? []).map((rt) => ({
          criterionId: rt.criterionId ?? rt.criterion?.id ?? '',
          criterionName: rt.criterionName ?? rt.criterion?.name ?? '',
          rating: rt.rating ?? null,
          comment: rt.comment ?? rt.note ?? rt.notes ?? null,
        })),
        overallRecommendation: toRecommendation(s.overallRecommendation),
        comment: s.comment ?? null,
        createdAt: s.createdAt ?? '',
      }),
    ),
    emailHistory: (r.communications ?? []).map(
      (c): EmailHistoryItem => ({
        id: c.id,
        subject: c.subject ?? '',
        sentToName: c.toEmail ?? c.sentToName ?? '',
        sentAt: c.sentAt ?? '',
        status: c.status ?? 'sent',
      }),
    ),
    activityLog: (r.activityLog ?? []).map(
      (a): ActivityLogItem => ({
        id: a.id,
        type: a.type ?? '',
        description: a.description ?? '',
        actorName: a.userName ?? a.actorName ?? null,
        createdAt: a.timestamp ?? a.createdAt ?? '',
        metadata: a.metadata ?? null,
      }),
    ),
    references: (r.references ?? []).map(
      (ref): Reference => ({
        id: ref.id,
        name: ref.name ?? '',
        relationship: ref.relationship ?? null,
        email: ref.email ?? null,
        phone: ref.phone ?? null,
        company: ref.company ?? null,
        position: ref.position ?? null,
        status: toReferenceStatus(ref.status),
        feedback: ref.feedback ?? null,
      }),
    ),
    availableStages: (r.availableStages ?? []).map(
      (st): PipelineStage => ({
        id: st.id,
        pipelineId: st.pipelineId ?? '',
        name: st.name,
        color: st.color ?? '#7f8894',
        order: st.order ?? 0,
        isDefault: st.isDefault ?? false,
        requiresScorecard: st.requiresScorecard ?? false,
        type: st.type ?? 'none',
        isHired: st.isHired ?? st.type === 'hired',
        isRejected: st.isRejected ?? st.type === 'rejected',
      }),
    ),
    defaultReplyTo: r.defaultReplyTo?.email ?? null,
    trialEnabled: r.trialEnabled ?? false,
    trialInvitation: r.trialInvitation ?? null,
  };
};

export const getApplicationProfile = async (
  departmentId: string,
  applicationId: string,
): Promise<ApplicationProfile> => {
  const { response } = await recruitmentApi<Wrapped<ProfileResource>>(
    `${departmentId}/applications/${applicationId}/profile`,
  );
  return mapProfile(response.data);
};

export const downloadApplicationDocument = async (
  departmentId: string,
  applicationId: string,
  documentId: string,
): Promise<Blob> => {
  const { response } = await recruitmentApi<Blob>(
    `${departmentId}/applications/${applicationId}/documents/${documentId}?download=1`,
    { responseType: 'blob' },
  );
  return response;
};

export const moveApplicationToStage = async (
  departmentId: string,
  applicationId: string,
  payload: MoveToStagePayload,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/move-to-stage`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
};

// "I already arranged this one myself": the card stops asking for a date.
export const markExternalInterview = async (departmentId: string, applicationId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/external-interview`, {
    method: 'POST',
  });
};

export const rejectApplication = async (
  departmentId: string,
  applicationId: string,
  rejectionReason?: string,
  notifyCandidate = true,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ rejectionReason, notifyCandidate }),
  });
};

export const sendApplicationEmail = async (
  departmentId: string,
  applicationId: string,
  payload: SendEmailPayload,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/send-email`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const addCandidateNote = async (
  departmentId: string,
  candidateId: string,
  payload: NotePayload,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/candidates/${candidateId}/notes`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const deleteCandidateNote = async (departmentId: string, candidateId: string, noteId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/candidates/${candidateId}/notes/${noteId}`, { method: 'DELETE' });
};

// Deliberately uses the main-app api wrapper: the hired member is created in the core backend
// (active membership + connection-info email), not in the recruitment service.
export const createPendingCollaborator = async (
  payload: PendingCollaboratorPayload,
): Promise<PendingCollaboratorResult> => {
  const { response } = await api<PendingCollaboratorResult>('collaborators/hire', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
};

export const convertToEmployee = async (departmentId: string, applicationId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/convert-to-employee`, {
    method: 'POST',
  });
};

export const archiveApplication = async (departmentId: string, applicationId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/archive`, { method: 'POST' });
};

export const createReference = async (
  departmentId: string,
  applicationId: string,
  payload: ReferenceWritePayload,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/references`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const updateReference = async (
  departmentId: string,
  applicationId: string,
  referenceId: string,
  payload: ReferenceUpdatePayload,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/references/${referenceId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
};

export const deleteReference = async (
  departmentId: string,
  applicationId: string,
  referenceId: string,
): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/references/${referenceId}`, {
    method: 'DELETE',
  });
};
