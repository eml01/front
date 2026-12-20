import { Moment } from 'moment';

export type Wrapped<T> = {
  data: T;
};

export type PaginationLinks = {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
};

export type PaginationMeta = {
  currentPage: number;
  from: number | null;
  lastPage: number;
  perPage: number;
  to: number | null;
  total: number;
};

export type Paginated<T> = {
  data: T[];
  links: PaginationLinks;
  meta: PaginationMeta;
};

export type RecruitmentAccess =
  | 'loading'
  | 'ok'
  | 'pack_required'
  | 'forbidden_platform'
  | 'forbidden_department'
  | 'error';

export type MutationCallbacks = {
  onSuccess: () => void;
  onError: (error: unknown) => void;
};

export type CalendarEvent = {
  title: string;
  start: Moment;
  end: Moment;
  location?: string;
  description?: string;
};

export type JobStatus = 'draft' | 'published' | 'closed' | 'archived';

export const EMPLOYMENT_TYPE_VALUES = [
  'full_time',
  'part_time',
  'student',
  'flexi',
  'freelance',
  'intern',
  'seasonal',
] as const;

export type EmploymentType = typeof EMPLOYMENT_TYPE_VALUES[number];

export const WORK_MODE_VALUES = ['on_site', 'hybrid', 'remote'] as const;

export type WorkMode = typeof WORK_MODE_VALUES[number];

export const toEmploymentType = (v: string | null | undefined): EmploymentType | null =>
  EMPLOYMENT_TYPE_VALUES.includes(v as EmploymentType) ? (v as EmploymentType) : null;

export const toWorkMode = (v: string | null | undefined): WorkMode | null =>
  WORK_MODE_VALUES.includes(v as WorkMode) ? (v as WorkMode) : null;

export const APPLICATION_SOURCES = ['careers_page', 'qr_code', 'talent_pool', 'manual'] as const;

export type ApplicationSource = typeof APPLICATION_SOURCES[number];

export type InterviewType = 'phone' | 'on_site' | 'video';

export type InterviewSummary = {
  id: string;
  status: 'proposed' | 'confirmed' | 'cancelled';
  type: InterviewType | null;
  /** A trial is an interview row with a category: cards must say so. */
  category: InterviewCategory | null;
  /** The confirmed time, or the earliest slot still on offer. */
  at: string | null;
  durationMinutes: number | null;
  slotCount: number;
};

export type EmailTemplateType =
  | 'application_received'
  | 'interview_invitation'
  | 'rejection'
  | 'offer_sent'
  | 'reminder'
  | 'user_invitation'
  | 'custom';

export type AutomationTrigger =
  | 'application_received'
  | 'stage_changed'
  | 'stage_duration_exceeded'
  | 'offer_accepted'
  | 'offer_declined'
  | 'consent_expiring'
  | 'inactivity_period';

export type AutomationActionType =
  | 'send_email'
  | 'notify_user'
  | 'change_stage'
  | 'create_task'
  | 'anonymize_candidate';

export type FormFieldType =
  | 'text'
  | 'textarea'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'multiselect'
  | 'checkbox'
  | 'date'
  | 'file';

export type LanguageRef = {
  id: string;
  shortcode: string;
  name: string;
};

export type JobBoardPosting = {
  channel: string;
  status: string;
  message: string | null;
  publishedAt: string | null;
};

export type Job = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  requirements: string | null;
  responsibilities: string | null;
  benefits: string | null;
  conclusion: string | null;
  status: JobStatus;
  employmentTypes: EmploymentType[];
  workMode: WorkMode | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  languageId: string | null;
  pipelineId: string;
  workScheduleInfo: string | null;
  applicationsCount: number;
  publicUrl: string;
  qrCode: { id: string; slug: string; label: string; isActive: boolean; publicUrl: string } | null;
  boardChannels: string[];
  notifyUserIds: string[];
  boardPostings: JobBoardPosting[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  languages?: LanguageRef[];
  translations?: JobTranslationContent[];
};

export type JobTranslationContent = {
  languageId: string;
  shortcode: string;
  name: string;
  title: string;
  description: string | null;
  requirements: string | null;
  responsibilities: string | null;
  benefits: string | null;
  conclusion: string | null;
};

export type JobTemplate = {
  id: string;
  name: string;
  translationId: string | null;
  languageId: string | null;
  title: string;
  description: string | null;
  requirements: string | null;
  responsibilities: string | null;
  benefits: string | null;
  conclusion: string | null;
  employmentTypes: EmploymentType[];
  workMode: WorkMode;
  defaultPipelineId: string | null;
  isActive: boolean;
  isGlobal: boolean;
  jobsCount: number;
  createdAt: string;
};

export type JobAnalyticsRow = {
  jobId: string;
  applicationsCount: number;
  hiresCount: number;
  timeToFillDays: number | null;
  publishedAt: string | null;
  firstHireAt: string | null;
  closedAt: string | null;
};

export type StageType = 'none' | 'hired' | 'rejected' | 'trial' | 'interview';

export type PipelineStage = {
  id: string;
  pipelineId: string;
  name: string;
  color: string;
  order: number;
  isDefault: boolean;
  requiresScorecard: boolean;
  type: StageType;
  isHired: boolean;
  isRejected: boolean;
};

export type Pipeline = {
  id: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
  stages: PipelineStage[];
};

// Null when the endpoint did not report on the documents, which is not the
// same as the candidate having none: the icons stay hidden either way, but
// the distinction matters to whoever reads this next.
export type CandidateAttachments = {
  cv: boolean;
  photo: boolean;
  video: boolean;
};

export type CandidateDetails = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  consentApplicationProcessing: boolean;
  consentTalentPool: boolean;
  dateOfBirth?: string | null;
  address?: string | null;
  city?: string | null;
  zip?: string | null;
  country?: string | null;
  languagePreference?: string | null;
  spokenLanguages?: string[] | null;
  availability?: string[] | null;
  niss?: string | null;
  attachments?: CandidateAttachments | null;
};

export type ApplicationAnswer = {
  fieldId: string;
  label: string;
  value: string | string[] | null;
  displayValue: string | null;
};

export type ApplicationDocument = {
  id: string;
  name: string;
  type: string;
  mimeType: string;
  url: string;
  uploadedAt: string;
  applicationId: string | null;
  applicationJobTitle: string | null;
  applicationAppliedAt: string | null;
  isCurrentApplication: boolean;
  previewUrl?: string | null;
};

export type StageHistoryItem = {
  id: string;
  fromStageId: string | null;
  toStageId: string;
  toStageName: string;
  movedByName: string | null;
  notes: string | null;
  createdAt: string;
};

export type Note = {
  id: string;
  body: string;
  authorName: string;
  createdAt: string;
};

export type ReferenceStatus = 'pending' | 'contacted' | 'completed' | 'declined';

export type Reference = {
  id: string;
  name: string;
  relationship: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  position: string | null;
  status: ReferenceStatus;
  feedback: string | null;
};

export type EmailHistoryItem = {
  id: string;
  subject: string;
  sentToName: string;
  sentAt: string;
  status: 'sent' | 'delivered' | 'opened' | 'bounced';
};

export type ActivityLogItem = {
  id: string;
  type: string;
  description: string;
  actorName: string | null;
  createdAt: string;
  metadata: Record<string, unknown> | null;
};

export type Application = {
  id: string;
  candidateId: string;
  jobId: string;
  jobTitle: string;
  source: ApplicationSource;
  sourceDetail: string | null;
  employmentType?: EmploymentType | null;
  message?: string | null;
  interviewAvailability?: string | null;
  pipelineStageId: string;
  subStatus: string | null;
  appliedAt: string;
  movedToStageAt: string | null;
  hiredAt: string | null;
  rejectedAt: string | null;
  archivedAt: string | null;
  employeeRecordId: string | null;
  rejectionReason: string | null;
  /** Where the candidate stands on their meeting: waiting on them to pick a
      slot, locked in, or nothing planned. */
  interviewStatus: 'proposed' | 'confirmed' | 'cancelled' | 'offline' | null;
  /** The meeting itself, so a card can show when and in what form. */
  interview: InterviewSummary | null;
  candidateDetails: CandidateDetails;
  stage?: {
    id: string;
    name: string;
    color: string;
    order: number;
    type: StageType;
    isHired: boolean;
    isRejected: boolean;
  } | null;
};

export type ApplicationProfile = Application & {
  stageHistory: StageHistoryItem[];
  documents: ApplicationDocument[];
  answers: ApplicationAnswer[];
  interviews: Interview[];
  notes: Note[];
  scorecards: Scorecard[];
  emailHistory: EmailHistoryItem[];
  activityLog: ActivityLogItem[];
  references: Reference[];
  availableStages: PipelineStage[];
  defaultReplyTo: string | null;
  trialEnabled: boolean;
  trialInvitation: TrialInvitationView | null;
};

export type TrialInvitationView = {
  id: string;
  status: string;
  slots: string[];
  chosenSlot: string | null;
  durationMinutes: number;
  location: string | null;
};

export type TalentPoolEntry = {
  id: string;
  candidateId: string;
  candidateName: string;
  addedByName: string;
  notes: string | null;
  createdAt: string;
  originalJobTitle: string | null;
  originalAppliedAt: string | null;
  originalApplicationId: string | null;
  spokenLanguages: string[];
};

export type Interviewer = {
  userId: string;
  name: string;
  isRequired: boolean;
};

export type InterviewStatus =
  | 'proposed'
  | 'confirmed'
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'rescheduled';

export type InterviewCategory = 'exploratory' | 'technical_case' | 'trial';

export type InterviewSlot = {
  id: string;
  startsAt: string;
  durationMinutes: number;
  order: number;
};

export type InterviewIntake = {
  id: string;
  submittedAt: string | null;
  hasSignedDocument: boolean;
};

export type Interview = {
  id: string;
  applicationId: string;
  candidateName: string;
  jobTitle?: string | null;
  type: InterviewType;
  category?: InterviewCategory | null;
  scheduledAt: string | null;
  durationMinutes: number;
  location: string | null;
  videoLink: string | null;
  interviewers: Interviewer[];
  status: InterviewStatus;
  proposedSlots?: InterviewSlot[];
  selectedSlotId?: string | null;
  publicToken?: string | null;
  intake?: InterviewIntake | null;
};

export type ScorecardCriterion = {
  id: string;
  name: string;
  description: string | null;
  order: number;
};

export const RECOMMENDATION_TYPES = ['strong_yes', 'yes', 'maybe', 'no'] as const;

export type RecommendationType = typeof RECOMMENDATION_TYPES[number];

export const toRecommendation = (v: string | null | undefined): RecommendationType | null =>
  RECOMMENDATION_TYPES.includes(v as RecommendationType) ? (v as RecommendationType) : null;

export type ScorecardRating = {
  criterionId: string;
  criterionName: string;
  rating: number | null;
  comment: string | null;
};

export type Scorecard = {
  id: string;
  applicationId: string;
  userName: string;
  ratings: ScorecardRating[];
  overallRecommendation: RecommendationType | null;
  comment: string | null;
  createdAt: string;
};

export type ScorecardAggregation = {
  totalScorecards: number;
  averageRating: number | null;
  recommendationBreakdown: Partial<Record<RecommendationType, number>>;
  criteriaAverages: { criterionId: string; average: number }[];
};

export type CapturePoint = {
  id: string;
  label: string;
  jobId: string;
  jobTitle: string;
  slug: string;
  publicUrl: string;
  isActive: boolean;
  createdAt: string;
};

export type EmailTemplateTranslation = {
  id: string;
  languageId: string;
  shortcode: string;
  name: string;
  subject: string;
  bodyHtml: string;
  bodyText: string | null;
};

export type EmailTemplate = {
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
  translations?: EmailTemplateTranslation[];
};

export type AutomationAction = {
  id: string;
  type: AutomationActionType;
  order: number;
  config: Record<string, unknown>;
};

export type AutomationRule = {
  id: string;
  name: string;
  trigger: AutomationTrigger;
  triggerConditions: Record<string, unknown> | null;
  actions: AutomationAction[];
  isActive: boolean;
  runsCount: number;
  createdAt: string;
};

export type AutomationExecution = {
  id: string;
  ruleId: string;
  status: 'success' | 'failed';
  message: string | null;
  executedAt: string;
};

export type FormFieldOption = {
  id: string;
  label: string;
  value: string;
  order: number;
};

export type FormField = {
  id: string;
  departmentId: string;
  jobId: string | null;
  sectionId: string | null;
  countryCode: string | null;
  name: string;
  label: string;
  placeholder: string | null;
  helpText: string | null;
  type: FormFieldType;
  isRequired: boolean;
  isVisible: boolean;
  order: number;
  options: FormFieldOption[] | null;
  isDefault: boolean;
  isActive: boolean;
  translations?: { languageId: string; label: string }[];
};

export type FormFieldTranslation = {
  id: string;
  formFieldId: string;
  languageId: string;
  label: string;
  placeholder: string | null;
  helpText: string | null;
};
