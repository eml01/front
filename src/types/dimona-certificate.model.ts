export type DimonaCertificateStep = 'why' | 'how' | 'input';

export type DimonaCredentialStatus = 'valid' | 'invalid' | 'unavailable';

export interface DimonaRegistration {
  id: number;
  /** Every onss row this one Client ID covers: an account declares one channel per ONSS number. */
  onssIds: number[];
  name: string | null;
  onss: string;
  companyId: string;
  clientId: string | null;
  validated: boolean;
}

export interface DimonaCertificateVideo {
  src: string;
  poster: string;
  duration: string | null;
}

export interface DimonaCertificatePrompt {
  mode: 'normal' | 'blocking';
  snoozed: boolean;
  deadline: string;
  daysLeft: number;
  overdue: boolean;
  resume: boolean;
  reachedStep: DimonaCertificateStep;
  seenCount: number;
  locale: string;
  certificateUrl: string | null;
  guideUrl: string | null;
  articleUrl: string | null;
  portalUrl: string | null;
  chamanUrl: string | null;
  video: DimonaCertificateVideo | null;
  registrations: DimonaRegistration[];
}

export interface DimonaCertificatePromptResponse {
  prompt: DimonaCertificatePrompt | null;
}

/** One line of the checklist v4 runs against the ONSS, already written for a reader. */
export interface DimonaCredentialCheck {
  key: string;
  label: string;
  status: string;
  detail: string | null;
}

export interface DimonaCredentialResult {
  onssId: number;
  status: DimonaCredentialStatus;
  error: string | null;
  checks?: DimonaCredentialCheck[];
}

export interface DimonaCredentialsResponse {
  results: DimonaCredentialResult[];
  registrations: DimonaRegistration[];
  done: boolean;
}

export type DimonaCertificateEvent = 'shown' | 'later' | 'step';
