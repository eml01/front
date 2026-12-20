import {
  ApplicantFields,
  CaptureApplicationPayload,
  IntakeSlot,
  IntakeSubmitData,
  InterviewConfirmation,
  InterviewIntakeView,
  PortalCandidate,
  PortalDocumentType,
  PortalProfilePayload,
  PortalSession,
  PortalStatus,
  PublicApplicationPayload,
} from './types';
import recruitmentApi from '@/api/recruitment';
import { asUtcIso } from '@/pages/app/team/recruitment/api/interviews';
import { FormField, FormFieldType } from '@/pages/app/team/recruitment/types';
import { Branding, PublicCaptureView, PublicJob } from '@/pages/public/recruitment/types';

const apiOrigin = (() => {
  try {
    return new URL(process.env.REACT_APP_RECRUITMENT_API_URL as string).origin;
  } catch {
    return '';
  }
})();

const absoluteAsset = (url: string | null | undefined): string | null => {
  if (!url) return null;
  if (/^https?:\/\//.test(url)) return url;
  return `${apiOrigin}${url.startsWith('/') ? '' : '/'}${url}`;
};

type PublicJobResource = {
  id: string;
  slug: string;
  status: PublicJob['status'];
  title: string;
  description: string | null;
  requirements: string | null;
  responsibilities?: string | null;
  benefits: string | null;
  conclusion: string | null;
  employmentTypes: PublicJob['employmentTypes'];
  workMode: PublicJob['workMode'];
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  salaryPeriod?: string | null;
  hoursPerWeek?: number | string | null;
  desiredStartDate?: string | null;
  workMoments?: string[] | null;
  publishedAt: string | null;
  recruiter?: { name: string; initials: string } | null;
  language: { id: string; code: string; name: string } | null;
  department?: { id: string; name: string; logoUrl?: string | null } | null;
  formFields?: CaptureFormFieldResource[];
};

const mapPublicJob = (r: PublicJobResource): PublicJob => ({
  id: r.id,
  slug: r.slug,
  status: r.status,
  title: r.title,
  description: r.description,
  requirements: r.requirements,
  responsibilities: r.responsibilities ?? null,
  benefits: r.benefits,
  conclusion: r.conclusion,
  employmentTypes: r.employmentTypes ?? [],
  workMode: r.workMode,
  salaryMin: r.salaryMin,
  salaryMax: r.salaryMax,
  currency: r.currency,
  salaryPeriod:
    r.salaryPeriod === 'hourly' || r.salaryPeriod === 'monthly' || r.salaryPeriod === 'yearly' ? r.salaryPeriod : null,
  hoursPerWeek: r.hoursPerWeek != null ? Number(r.hoursPerWeek) : null,
  desiredStartDate: r.desiredStartDate ?? null,
  workMoments: r.workMoments ?? [],
  publishedAt: r.publishedAt,
  recruiter: r.recruiter ?? null,
  language: r.language ? { id: r.language.id, code: r.language.code, name: r.language.name } : null,
  department: r.department
    ? { id: r.department.id, name: r.department.name, logoUrl: absoluteAsset(r.department.logoUrl) }
    : null,
  formFields: (r.formFields ?? []).map(mapCaptureFormField),
});

export const listPublicJobs = async (departmentId: string, lang?: string): Promise<PublicJob[]> => {
  const langParam = lang ? `&lang=${encodeURIComponent(lang)}` : '';
  const { response } = await recruitmentApi<{ data: PublicJobResource[] }>(
    `public/jobs?departmentId=${encodeURIComponent(departmentId)}&perPage=100${langParam}`,
  );
  return response.data.map(mapPublicJob);
};

export const getPublicJob = async (idOrSlug: string, lang?: string): Promise<PublicJob> => {
  const langParam = lang ? `?lang=${encodeURIComponent(lang)}` : '';
  const { response } = await recruitmentApi<{ data: PublicJobResource }>(
    `public/jobs/${encodeURIComponent(idOrSlug)}${langParam}`,
  );
  return mapPublicJob(response.data);
};

export type PublicCareersConfig = {
  careersMode: 'company' | 'jobs';
  languageCode: string | null;
  countryCode: string | null;
  companyName: string;
  logoUrl: string | null;
  heroUrl: string | null;
  tagline: string | null;
  about: string | null;
  sector: string | null;
  foundedYear: number | null;
  hqAddress: string | null;
  websiteUrl: string | null;
  linkedinUrl: string | null;
  legalUrl: string | null;
  privacyUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  accentColor: string | null;
  backgroundColor: string | null;
  textColor: string | null;
  openJobsCount: number;
};

type PublicCareersConfigResource = Partial<PublicCareersConfig> & { careersMode?: string | null };

export const getPublicCareersConfig = async (
  departmentId: string,
  lang?: string,
): Promise<PublicCareersConfig> => {
  // The company texts exist per language server-side; without this the page
  // switched its own labels and kept the tenant's texts in one language.
  const query = lang ? `?lang=${encodeURIComponent(lang)}` : '';
  const { response } = await recruitmentApi<{ data: PublicCareersConfigResource }>(
    `public/careers/${encodeURIComponent(departmentId)}${query}`,
  );
  const d = response.data;
  return {
    careersMode: d.careersMode === 'company' ? 'company' : 'jobs',
    languageCode: d.languageCode ?? null,
    countryCode: d.countryCode ?? null,
    companyName: d.companyName ?? '',
    logoUrl: absoluteAsset(d.logoUrl),
    heroUrl: absoluteAsset(d.heroUrl),
    tagline: d.tagline ?? null,
    about: d.about ?? null,
    sector: d.sector ?? null,
    foundedYear: d.foundedYear ?? null,
    hqAddress: d.hqAddress ?? null,
    websiteUrl: d.websiteUrl ?? null,
    linkedinUrl: d.linkedinUrl ?? null,
    legalUrl: d.legalUrl ?? null,
    privacyUrl: d.privacyUrl ?? null,
    primaryColor: d.primaryColor ?? null,
    secondaryColor: d.secondaryColor ?? null,
    accentColor: d.accentColor ?? null,
    backgroundColor: d.backgroundColor ?? null,
    textColor: d.textColor ?? null,
    openJobsCount: d.openJobsCount ?? 0,
  };
};

const appendApplicantFields = (form: FormData, p: ApplicantFields): void => {
  form.append('firstName', p.firstName);
  form.append('lastName', p.lastName);
  form.append('email', p.email);
  form.append('birthdate', p.birthdate);
  form.append('address', p.address);
  form.append('city', p.city);
  form.append('zip', p.zip);
  form.append('country', p.country);
  form.append('employmentType', p.employmentType);
  if (p.message) form.append('message', p.message);
  if (p.interviewAvailability) form.append('interviewAvailability', p.interviewAvailability);
  if (p.phone) form.append('phone', p.phone);
  if (p.languageId) form.append('languageId', p.languageId);
  (p.spokenLanguages ?? []).forEach((id) => form.append('spokenLanguages[]', id));
  if (p.secondaryAddress) form.append('secondaryAddress', p.secondaryAddress);
  if (p.secondaryCity) form.append('secondaryCity', p.secondaryCity);
  if (p.secondaryZip) form.append('secondaryZip', p.secondaryZip);
  if (p.secondaryCountry) form.append('secondaryCountry', p.secondaryCountry);
  form.append('consentApplicationProcessing', p.consentApplicationProcessing ? '1' : '0');
  if (p.consentTalentPool) form.append('consentTalentPool', '1');
  if (p.cv) form.append('cv', p.cv);
  if (p.photo) form.append('photo', p.photo);
  if (p.video) form.append('video', p.video);
  (p.availability ?? []).forEach((slot) => form.append('availability[]', slot));
  Object.entries(p.answers ?? {}).forEach(([fieldId, value]) => {
    if (Array.isArray(value)) value.forEach((v) => form.append(`answers[${fieldId}][]`, v));
    else if (value != null && value !== '') form.append(`answers[${fieldId}]`, value);
  });
};

export const submitPublicApplication = async (payload: PublicApplicationPayload): Promise<string> => {
  const form = new FormData();
  form.append('jobId', payload.jobId);
  if (payload.captureSlug) form.append('captureSlug', payload.captureSlug);
  appendApplicantFields(form, payload);
  const { headers } = await recruitmentApi<unknown>('public/applications', { method: 'POST', body: form });
  return headers.get('X-Message') ?? '';
};

type CaptureFormFieldResource = {
  id: string;
  type: FormFieldType | 'select';
  label: string;
  name?: string | null;
  placeholder?: string | null;
  helpText?: string | null;
  isRequired?: boolean;
  isVisible?: boolean;
  order?: number;
  options?: { id: string; label: string; value: string; order: number }[] | null;
  translations?: { languageId: string; label: string }[] | null;
};

type CaptureResource = {
  status?: 'active' | 'expired' | null;
  companySlug?: string | null;
  jobId: string;
  jobTitle: string | null;
  departmentId: string;
  formFields: CaptureFormFieldResource[];
  branding: Partial<Branding> | null;
};

const mapCaptureFormField = (f: CaptureFormFieldResource): FormField => ({
  id: f.id,
  isDefault: false,
  isActive: true,
  departmentId: '',
  jobId: null,
  sectionId: null,
  countryCode: null,
  name: f.name ?? '',
  label: f.label,
  placeholder: f.placeholder ?? null,
  helpText: f.helpText ?? null,
  type: f.type === 'select' ? 'dropdown' : f.type,
  isRequired: f.isRequired ?? false,
  isVisible: f.isVisible ?? true,
  order: f.order ?? 0,
  options: f.options ? f.options.map((o) => ({ id: o.id, label: o.label, value: o.value, order: o.order })) : null,
  translations: f.translations?.map((tr) => ({ languageId: tr.languageId, label: tr.label })),
});

export const mapBranding = (b: Partial<Branding> | null): Branding => ({
  name: b?.name ?? '',
  logoUrl: absoluteAsset(b?.logoUrl),
  primaryColor: b?.primaryColor ?? '#00A651',
  secondaryColor: b?.secondaryColor ?? '#273140',
});

export const getCapture = async (slug: string): Promise<PublicCaptureView> => {
  const { response } = await recruitmentApi<{ data: CaptureResource }>(`public/capture/${slug}`);
  const d = response.data;
  return {
    status: d.status === 'expired' ? 'expired' : 'active',
    companySlug: d.companySlug ?? null,
    jobId: d.jobId,
    jobTitle: d.jobTitle,
    departmentId: d.departmentId,
    formFields: (d.formFields ?? []).map(mapCaptureFormField),
    branding: mapBranding(d.branding),
  };
};

export const submitCaptureApplication = async (slug: string, payload: CaptureApplicationPayload): Promise<string> => {
  const form = new FormData();
  appendApplicantFields(form, payload);
  const { headers } = await recruitmentApi<unknown>(`public/capture/${slug}/apply`, { method: 'POST', body: form });
  return headers.get('X-Message') ?? '';
};

const portalAuth = (sessionToken: string) => ({ Authorization: `Bearer ${sessionToken}` });

export const portalRequestAccess = async (email: string): Promise<string> => {
  const { response } = await recruitmentApi<{ token: string }>('public/portal/request-access', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return response.token;
};

const mapPortalCandidate = (c: Partial<PortalCandidate> | null | undefined): PortalCandidate => ({
  id: c?.id ?? '',
  firstName: c?.firstName ?? '',
  lastName: c?.lastName ?? '',
  email: c?.email ?? '',
  phone: c?.phone ?? null,
  address: c?.address ?? null,
  city: c?.city ?? null,
  zip: c?.zip ?? null,
  country: c?.country ?? null,
  languageId: c?.languageId ?? null,
});

export const portalAuthenticate = async (token: string): Promise<PortalSession> => {
  const { response } = await recruitmentApi<{
    session_token: string;
    candidate: Partial<PortalCandidate> | null;
    application: { id?: string | null; jobId?: string | null } | null;
  }>('public/portal/authenticate', { method: 'POST', body: JSON.stringify({ token }) });
  return {
    sessionToken: response.session_token,
    candidate: mapPortalCandidate(response.candidate),
    application: { id: response.application?.id ?? '', jobId: response.application?.jobId ?? '' },
  };
};

export const portalStatus = async (sessionToken: string, applicationId: string): Promise<PortalStatus> => {
  const { response } = await recruitmentApi<{ data?: Partial<PortalStatus> | null }>(
    `public/portal/applications/${applicationId}/status`,
    { headers: portalAuth(sessionToken) },
  );
  const d = response.data ?? {};
  return {
    status: d.status ?? '',
    job: d.job ?? null,
    interviews: (d.interviews ?? []).map((iv) => ({ ...iv, scheduledAt: asUtcIso(iv.scheduledAt) })),
    offer: d.offer ?? null,
  };
};

export const NEUTRAL_BRANDING: Branding = {
  name: '',
  logoUrl: null,
  primaryColor: '#00A651',
  secondaryColor: '#273140',
};

export const portalGdprExport = async (sessionToken: string): Promise<void> => {
  await recruitmentApi<unknown>('public/portal/gdpr/export', { method: 'POST', headers: portalAuth(sessionToken) });
};

export const portalGdprDelete = async (sessionToken: string): Promise<void> => {
  await recruitmentApi<unknown>('public/portal/gdpr/delete', { method: 'POST', headers: portalAuth(sessionToken) });
};

export const portalUpdateProfile = async (sessionToken: string, payload: PortalProfilePayload): Promise<void> => {
  await recruitmentApi<unknown>('public/portal/profile', {
    method: 'PUT',
    headers: portalAuth(sessionToken),
    body: JSON.stringify(payload),
  });
};

export const portalUploadDocument = async (
  sessionToken: string,
  payload: { file: File; type: PortalDocumentType; applicationId?: string },
): Promise<void> => {
  const form = new FormData();
  form.append('file', payload.file);
  form.append('type', payload.type);
  if (payload.applicationId) form.append('applicationId', payload.applicationId);
  await recruitmentApi<unknown>('public/portal/documents', {
    method: 'POST',
    headers: portalAuth(sessionToken),
    body: form,
  });
};

export const portalRescheduleInterview = async (
  sessionToken: string,
  interviewId: string,
  scheduledAt: string,
): Promise<void> => {
  await recruitmentApi<unknown>(`public/portal/interviews/${interviewId}/reschedule`, {
    method: 'PUT',
    headers: portalAuth(sessionToken),
    body: JSON.stringify({ scheduledAt }),
  });
};

export const portalCancelInterview = async (
  sessionToken: string,
  interviewId: string,
  cancellationReason: string,
): Promise<void> => {
  await recruitmentApi<unknown>(`public/portal/interviews/${interviewId}/cancel`, {
    method: 'POST',
    headers: portalAuth(sessionToken),
    body: JSON.stringify({ cancellationReason }),
  });
};


export const requestInterviewPin = async (publicToken: string): Promise<string | null> => {
  const { response } = await recruitmentApi<{ language?: string | null }>(
    `public/interviews/${publicToken}/request-pin`,
    { method: 'POST' },
  );
  return response.language ?? null;
};

export const verifyInterviewPin = async (
  publicToken: string,
  pin: string,
): Promise<{ accessToken: string; language: string | null }> => {
  const { response } = await recruitmentApi<{ accessToken: string; language?: string | null }>(
    `public/interviews/${publicToken}/verify-pin`,
    { method: 'POST', body: JSON.stringify({ pin }) },
  );
  return { accessToken: response.accessToken, language: response.language ?? null };
};

type IntakeResource = {
  data: {
    id: string;
    status: string;
    category?: string | null;
    type: string;
    durationMinutes: number;
    location?: string | null;
    videoLink?: string | null;
    proposedSlots?: IntakeSlot[] | null;
    languageCode?: string | null;
  };
  prefill?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    birthdate?: string | null;
    street?: string | null;
    zip?: string | null;
    city?: string | null;
    country?: string | null;
  } | null;
  meta?: {
    alreadySubmitted?: boolean;
    alreadyConfirmed?: boolean;
    jobTitle?: string | null;
    company?: string | null;
    language?: string | null;
    departmentId?: string | null;
  } | null;
};

export const getInterviewIntake = async (publicToken: string): Promise<InterviewIntakeView> => {
  const { response } = await recruitmentApi<IntakeResource>(`public/interviews/${publicToken}/intake`);
  const d = response.data;
  return {
    id: d.id,
    status: d.status,
    category: d.category ?? null,
    type: d.type,
    durationMinutes: d.durationMinutes,
    location: d.location ?? null,
    videoLink: d.videoLink ?? null,
    proposedSlots: (d.proposedSlots ?? []).map((s) => ({
      id: s.id,
      startsAt: asUtcIso(s.startsAt),
      durationMinutes: s.durationMinutes,
      order: s.order,
    })),
    prefill: {
      firstName: response.prefill?.firstName ?? '',
      lastName: response.prefill?.lastName ?? '',
      email: response.prefill?.email ?? '',
      phone: response.prefill?.phone ?? '',
      birthdate: response.prefill?.birthdate ?? null,
      street: response.prefill?.street ?? null,
      zip: response.prefill?.zip ?? null,
      city: response.prefill?.city ?? null,
      country: response.prefill?.country ?? null,
    },
    languageCode: response.meta?.language ?? d.languageCode ?? null,
    alreadySubmitted: !!response.meta?.alreadySubmitted,
    alreadyConfirmed: !!response.meta?.alreadyConfirmed,
    jobTitle: response.meta?.jobTitle ?? null,
    company: response.meta?.company ?? null,
    departmentId: response.meta?.departmentId ?? null,
  };
};

const intakeScalars = (d: IntakeSubmitData): Record<string, string | number | boolean> => {
  const out: Record<string, string | number | boolean> = {
    selectedSlotId: d.selectedSlotId,
    declarationInfoCorrect: d.declarationInfoCorrect,
    declarationConfidentialityAccepted: d.declarationConfidentialityAccepted,
    signatureType: d.signatureType,
  };
  const optional: (keyof IntakeSubmitData)[] = [
    'firstName',
    'lastName',
    'nationalRegistrationNumber',
    'civilState',
    'dependentChildren',
    'sex',
    'nationality',
    'birthdate',
    'birthPlace',
    'birthCountry',
    'address',
    'email',
    'phone',
    'iban',
    'transportToWorkMean',
    'transportToWorkDistance',
    'transportFromWorkMean',
    'transportFromWorkDistance',
  ];
  optional.forEach((k) => {
    const v = d[k];
    if (v !== undefined && v !== null && v !== '') out[k] = v as string | number;
  });
  return out;
};

export const submitInterviewIntake = async (
  publicToken: string,
  data: IntakeSubmitData,
): Promise<InterviewConfirmation> => {
  const scalars = intakeScalars(data);
  const extra = data.extraAnswers ?? {};

  let body: BodyInit;
  if (data.signatureType === 'uploaded' && data.signatureFile) {
    const fd = new FormData();
    Object.entries(scalars).forEach(([k, v]) => fd.append(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)));
    fd.append('extraAnswers', JSON.stringify(extra));
    fd.append('signatureFile', data.signatureFile);
    body = fd;
  } else {
    body = JSON.stringify({ ...scalars, extraAnswers: extra, signature: data.signature });
  }

  const { response } = await recruitmentApi<{ confirmation: InterviewConfirmation }>(
    `public/interviews/${publicToken}/intake`,
    { method: 'POST', body },
  );
  const c = response.confirmation;
  return {
    scheduledAt: asUtcIso(c.scheduledAt),
    endsAt: asUtcIso(c.endsAt),
    durationMinutes: c.durationMinutes,
    type: c.type,
    location: c.location ?? null,
    videoLink: c.videoLink ?? null,
    jobTitle: c.jobTitle,
    company: c.company,
  };
};

export const confirmInterviewSlot = async (publicToken: string, slotId: string): Promise<InterviewConfirmation> => {
  const { response } = await recruitmentApi<{ confirmation: InterviewConfirmation }>(
    `public/interviews/${publicToken}/confirm`,
    { method: 'POST', body: JSON.stringify({ slotId }) },
  );
  const c = response.confirmation;
  return {
    scheduledAt: asUtcIso(c.scheduledAt),
    endsAt: asUtcIso(c.endsAt),
    durationMinutes: c.durationMinutes,
    type: c.type,
    location: c.location ?? null,
    videoLink: c.videoLink ?? null,
    jobTitle: c.jobTitle,
    company: c.company,
  };
};
