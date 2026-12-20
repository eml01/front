import { EmploymentType, FormField, JobStatus, WorkMode } from '@/pages/app/team/recruitment/types';

export type Language = {
  id: string;
  code: string;
  name: string;
}

export type Branding = {
  name: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
}

export type PublicCaptureView = {
  /** "expired" when the poster outlived its offer: the point was switched
      off, or the job it points at is no longer published. */
  status: 'active' | 'expired';
  companySlug: string | null;
  jobId: string;
  jobTitle: string | null;
  departmentId: string;
  formFields: FormField[];
  branding: Branding;
}

export type PublicJobDepartment = {
  id: string;
  name: string;
  logoUrl: string | null;
}

export type PublicJob = {
  id: string;
  slug: string;
  status: JobStatus;
  title: string;
  description: string | null;
  requirements: string | null;
  responsibilities: string | null;
  benefits: string | null;
  conclusion: string | null;
  employmentTypes: EmploymentType[];
  workMode: WorkMode;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  salaryPeriod: 'hourly' | 'monthly' | 'yearly' | null;
  hoursPerWeek: number | null;
  desiredStartDate: string | null;
  workMoments: string[];
  publishedAt: string | null;
  language: Language | null;
  department: PublicJobDepartment | null;
  recruiter: { name: string; initials: string } | null;
  formFields: FormField[];
}

export type ApplicantFields = {
  firstName: string;
  lastName: string;
  email: string;
  birthdate: string;
  address: string;
  city: string;
  zip: string;
  country: string;
  employmentType: string;
  message?: string;
  interviewAvailability?: string;
  phone?: string;
  languageId?: string;
  spokenLanguages?: string[];
  secondaryAddress?: string;
  secondaryCity?: string;
  secondaryZip?: string;
  secondaryCountry?: string;
  consentApplicationProcessing: boolean;
  consentTalentPool?: boolean;
  cv?: File | null;
  photo?: File | null;
  video?: File | null;
  availability?: string[];
  answers?: Record<string, string | string[]>;
};

export type PublicApplicationPayload = ApplicantFields & {
  jobId: string;
  /** Capture point slug carried by a scanned QR, so the poster keeps its credit. */
  captureSlug?: string | null;
};

export type CaptureApplicationPayload = ApplicantFields;

export type PortalCandidate = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  zip?: string | null;
  country?: string | null;
  languageId?: string | null;
};

export type PortalSession = {
  sessionToken: string;
  candidate: PortalCandidate;
  application: { id: string; jobId: string };
};

export type PortalStatus = {
  status: string;
  job: { id: string; title: string } | null;
  interviews: { id: string; type: string; status: string; scheduledAt: string }[];
  offer: { id: string; status: string } | null;
};

export type PortalProfilePayload = {
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  zip?: string | null;
  country?: string | null;
  languageId?: string | null;
};

export type PortalDocumentType = 'cv' | 'cover_letter' | 'certificate' | 'other';

export type IntakeSlot = { id: string; startsAt: string; durationMinutes: number; order: number };

export type InterviewIntakeView = {
  id: string;
  status: string;
  category: string | null;
  type: string;
  durationMinutes: number;
  location: string | null;
  videoLink: string | null;
  proposedSlots: IntakeSlot[];
  prefill: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    birthdate: string | null;
    street: string | null;
    zip: string | null;
    city: string | null;
    country: string | null;
  };
  languageCode: string | null;
  alreadySubmitted: boolean;
  alreadyConfirmed: boolean;
  jobTitle: string | null;
  company: string | null;
  departmentId: string | null;
};

export type InterviewConfirmation = {
  scheduledAt: string;
  endsAt: string;
  durationMinutes: number;
  type: string;
  location: string | null;
  videoLink: string | null;
  jobTitle: string;
  company: string;
};

export type IntakeSubmitData = {
  selectedSlotId: string;
  firstName?: string;
  lastName?: string;
  nationalRegistrationNumber?: string;
  civilState?: string;
  dependentChildren?: number;
  sex?: string;
  nationality?: string;
  birthdate?: string;
  birthPlace?: string;
  birthCountry?: string;
  address?: string;
  email?: string;
  phone?: string;
  iban?: string;
  transportToWorkMean?: string;
  transportToWorkDistance?: number;
  transportFromWorkMean?: string;
  transportFromWorkDistance?: number;
  extraAnswers?: Record<string, unknown>;
  declarationInfoCorrect: boolean;
  declarationConfidentialityAccepted: boolean;
  signatureType: 'drawn' | 'uploaded';
  signature?: string;
  signatureFile?: File;
};

export type PortalStep = 'request' | 'authenticate' | 'status';

export type IntakeStep = 'request' | 'verify' | 'form' | 'done';

export type SignaturePadInstance = {
  isEmpty: () => boolean;
  toDataURL: (type?: string) => string;
  clear: () => void;
};

export type ApplyData = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  birthdate: string;
  address: string;
  city: string;
  zip: string;
  country: string;
  employmentType: string;
  message?: string;
  interviewAvailability?: string;
  languageId?: string;
  spokenLanguages?: string[];
  secondaryAddress?: string;
  secondaryCity?: string;
  secondaryZip?: string;
  secondaryCountry?: string;
  consentApplicationProcessing: boolean;
  consentTalentPool?: boolean;
  cv: File | null;
  photo?: File | null;
  video?: File | null;
  availability?: string[];
  answers: Record<string, string | string[]>;
};
