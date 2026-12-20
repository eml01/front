import {
  Application,
  ApplicationSource,
  CandidateAttachments,
  EmailHistoryItem,
  InterviewCategory,
  InterviewStatus,
  InterviewCategory,
  InterviewType,
  Paginated,
  ReferenceStatus,
  StageType,
} from '@/pages/app/team/recruitment/types';

export type NestedCandidate = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  consentApplication?: boolean;
  consentTalentPool?: boolean;
  availability?: string[] | null;
  attachments?: CandidateAttachments | null;
};

export type ApplicationResource = {
  id: string;
  candidateId: string;
  jobId: string;
  source: ApplicationSource;
  sourceDetail: string | null;
  employmentType?: string | null;
  message?: string | null;
  interviewAvailability?: string | null;
  pipelineStageId: string;
  subStatus: string | null;
  appliedAt: string;
  movedToStageAt: string | null;
  hiredAt: string | null;
  rejectedAt: string | null;
  archivedAt?: string | null;
  employeeRecordId?: string | null;
  rejectionReason: string | null;
  interviewStatus?: 'proposed' | 'confirmed' | 'cancelled' | 'offline' | null;
  interview?: {
    id: string;
    status: 'proposed' | 'confirmed' | 'cancelled';
    type: InterviewType | null;
    category: InterviewCategory | null;
    at: string | null;
    durationMinutes: number | null;
    slotCount: number;
  } | null;
  candidate?: NestedCandidate | null;
  job?: { id: string; title: string } | null;
  pipelineStage?: {
    id: string;
    name: string;
    color: string;
    order: number;
    type?: StageType | null;
    isHired?: boolean | null;
    isRejected?: boolean | null;
  } | null;
};

export type ArchiveFilter = 'active' | 'archived' | 'all';

export type ApplicationListParams = {
  jobId?: string;
  pipelineStageId?: string;
  source?: ApplicationSource;
  search?: string;
  appliedFrom?: string;
  appliedTo?: string;
  archived?: ArchiveFilter;
  employmentType?: string;
  availabilityDays?: string[];
  availabilityParts?: string[];
  spokenLanguageIds?: string[];
  perPage?: number;
  page?: number;
};

export type ApplicationListResult = {
  applications: Application[];
  meta: Paginated<ApplicationResource>['meta'];
};

export type StageHistoryResource = {
  id: string;
  fromStage?: { id: string } | null;
  toStage?: { id: string; name: string } | null;
  toStageId?: string | null;
  toStageName?: string | null;
  movedBy?: { email?: string | null } | null;
  movedByName?: string | null;
  notes?: string | null;
  movedAt?: string | null;
  createdAt?: string | null;
};

export type DocumentResource = {
  id: string;
  fileName?: string | null;
  name?: string | null;
  type?: string | null;
  url?: string | null;
  createdAt?: string | null;
  uploadedAt?: string | null;
  applicationId?: string | null;
  applicationJobTitle?: string | null;
  applicationAppliedAt?: string | null;
  isCurrentApplication?: boolean;
};

export type AnswerResource = {
  fieldId?: string | null;
  formFieldId?: string | null;
  fieldLabel?: string | null;
  label?: string | null;
  answerDisplay?: string | null;
  answer?: string | string[] | null;
  value?: string | string[] | null;
};

export type ProfileInterviewerResource = {
  userId?: string | null;
  name?: string | null;
  isRequired?: boolean | null;
  user?: { id?: string | null; name?: string | null } | null;
};

export type ProfileInterviewResource = {
  id: string;
  applicationId?: string | null;
  type: InterviewType;
  category?: InterviewCategory | null;
  scheduledAt: string | null;
  durationMinutes?: number | null;
  location?: string | null;
  videoLink?: string | null;
  meetingUrl?: string | null;
  interviewers?: ProfileInterviewerResource[] | null;
  status: InterviewStatus;
  proposedSlots?: { id: string; startsAt: string; durationMinutes: number; order: number }[] | null;
  selectedSlotId?: string | null;
  publicToken?: string | null;
  intake?: { id: string; submittedAt: string | null; hasSignedDocument: boolean } | null;
};

export type NoteResource = {
  id: string;
  content?: string | null;
  body?: string | null;
  authorName?: string | null;
  createdAt?: string | null;
};

export type ScorecardRatingResource = {
  criterionId?: string | null;
  criterionName?: string | null;
  criterion?: { id?: string | null; name?: string | null } | null;
  rating?: number | null;
  comment?: string | null;
  note?: string | null;
  notes?: string | null;
};

export type ProfileScorecardResource = {
  id: string;
  applicationId?: string | null;
  userName?: string | null;
  interviewerName?: string | null;
  ratings?: ScorecardRatingResource[] | null;
  overallRecommendation?: string | null;
  comment?: string | null;
  createdAt?: string | null;
};

export type CommunicationResource = {
  id: string;
  subject?: string | null;
  toEmail?: string | null;
  sentToName?: string | null;
  sentAt?: string | null;
  status?: EmailHistoryItem['status'] | null;
};

export type ActivityLogResource = {
  id: string;
  type?: string | null;
  description?: string | null;
  actorName?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  timestamp?: string | null;
  createdAt?: string | null;
  metadata?: Record<string, unknown> | null;
};

export type ReferenceResource = {
  id: string;
  name?: string | null;
  relationship?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  position?: string | null;
  status?: string | null;
  feedback?: string | null;
};

export type AvailableStageResource = {
  id: string;
  pipelineId?: string | null;
  name: string;
  color?: string | null;
  order?: number | null;
  isDefault?: boolean | null;
  requiresScorecard?: boolean | null;
  type?: StageType | null;
  isHired?: boolean | null;
  isRejected?: boolean | null;
};

export type ProfileResource = {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string | null;
  jobId: string;
  jobTitle: string;
  currentStageId: string;
  source: ApplicationSource;
  sourceDetail?: string | null;
  employmentType?: string | null;
  message?: string | null;
  interviewAvailability?: string | null;
  appliedAt: string;
  hiredAt: string | null;
  rejectedAt: string | null;
  archivedAt?: string | null;
  employeeRecordId?: string | null;
  rejectionReason: string | null;
  history?: StageHistoryResource[];
  documents?: DocumentResource[];
  answers?: AnswerResource[];
  interviews?: ProfileInterviewResource[];
  notes?: NoteResource[];
  scorecards?: ProfileScorecardResource[];
  communications?: CommunicationResource[];
  activityLog?: ActivityLogResource[];
  references?: ReferenceResource[];
  candidateDetails?: {
    firstName?: string;
    lastName?: string;
    consentApplication?: boolean;
    consentTalentPool?: boolean;
    dateOfBirth?: string | null;
    address?: string | null;
    city?: string | null;
    zip?: string | null;
    country?: string | null;
    languagePreference?: string | null;
    spokenLanguages?: string[] | null;
    availability?: string[] | null;
    niss?: string | null;
  } | null;
  availableStages?: AvailableStageResource[];
  defaultReplyTo?: { email: string; name: string } | null;
  trialEnabled?: boolean;
  trialInvitation?: TrialInvitationView | null;
};

export type TrialInvitationView = {
  id: string;
  status: string;
  slots: string[];
  chosenSlot: string | null;
  durationMinutes: number;
  location: string | null;
};

export type ManualApplicationPayload = {
  jobId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  languageId?: string;
  /** Where they came from, in the recruiter's words. */
  message?: string;
};

export type MoveToStagePayload = {
  pipelineStageId: string;
  notes?: string;
  /** Only read when the move lands in the rejected column. */
  notifyCandidate?: boolean;
};

export type PendingCollaboratorPayload = {
  departmentId: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  birthDate?: string;
  niss?: string;
  languageId?: number;
  address?: {
    street?: string;
    zipCode?: string;
    city?: string;
    countryCode?: string;
  };
};

export type PendingCollaboratorResult = {
  recordId: number | string;
  userId: number | string;
  departmentId: number | string;
  accountId: number | string;
  email: string;
  newProfile: boolean;
  newUser: boolean;
  reactivated: boolean;
};

export type SendEmailPayload = {
  subject: string;
  body: string;
  replyToEmail?: string;
  replyToName?: string;
};

export type NotePayload = {
  content: string;
  applicationId?: string;
  isPrivate?: boolean;
};

export type ReferenceWritePayload = {
  name: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  position?: string | null;
  relationship?: string | null;
};

export type ReferenceUpdatePayload = Partial<
  ReferenceWritePayload & { status: ReferenceStatus; feedback: string | null }
>;
