import { FormField } from '@/pages/app/team/recruitment/types';
import { ApplyData } from '../types';
import moment from 'moment';

const str = (v: unknown): string => (v == null ? '' : String(v).trim());
const optionalStr = (v: unknown): string | undefined => {
  const s = str(v);
  return s || undefined;
};

export const CV_MAX_BYTES = 10 * 1024 * 1024;
export const CV_EXTENSIONS = ['pdf', 'doc', 'docx'];

export const buildApplyData = (
  values: Record<string, unknown>,
  opts: { cv: File | null; photo?: File | null; video?: File | null; showSecondary: boolean; visibleFields: FormField[] },
): ApplyData => {
  const answers: Record<string, string | string[]> = {};
  opts.visibleFields.forEach((f) => {
    const v = values[f.id];
    if (v === undefined || v === null || v === '') return;
    if (moment.isMoment(v)) {
      answers[f.id] = v.format('YYYY-MM-DD');
      return;
    }
    // Masked date inputs produce DD/MM/YYYY strings; the backend expects ISO.
    if (f.type === 'date' && typeof v === 'string') {
      const parsed = moment(v, 'DD/MM/YYYY', true);
      answers[f.id] = parsed.isValid() ? parsed.format('YYYY-MM-DD') : v;
      return;
    }
    answers[f.id] = typeof v === 'boolean' ? (v ? '1' : '0') : (v as string | string[]);
  });
  return {
    firstName: str(values.firstName),
    lastName: str(values.lastName),
    email: str(values.email),
    phone: optionalStr(values.phone),
    birthdate: moment.isMoment(values.birthdate)
      ? values.birthdate.format('YYYY-MM-DD')
      : moment(String(values.birthdate), 'DD/MM/YYYY', true).format('YYYY-MM-DD'),
    employmentType: str(values.employmentType),
    message: optionalStr(values.message),
    interviewAvailability: optionalStr(values.interviewAvailability),
    address: str(values.address),
    city: str(values.city),
    zip: str(values.zip),
    country: str(values.country),
    languageId: (values.languageId as string) || undefined,
    spokenLanguages: (values.spokenLanguages as string[])?.length ? (values.spokenLanguages as string[]) : undefined,
    secondaryAddress: opts.showSecondary ? optionalStr(values.secondaryAddress) : undefined,
    secondaryCity: opts.showSecondary ? optionalStr(values.secondaryCity) : undefined,
    secondaryZip: opts.showSecondary ? optionalStr(values.secondaryZip) : undefined,
    secondaryCountry: opts.showSecondary ? (values.secondaryCountry as string) || undefined : undefined,
    // The checkbox was removed from the wizard: submitting the application IS
    // the consent (the privacy note stays in the footer). The backend still
    // requires the flag.
    consentApplicationProcessing: true,
    consentTalentPool: values.consentTalentPool === undefined ? undefined : !!values.consentTalentPool,
    cv: opts.cv,
    photo: opts.photo ?? null,
    video: opts.video ?? null,
    availability: (values.availability as string[])?.length ? (values.availability as string[]) : undefined,
    answers,
  };
};
