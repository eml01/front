import { InterviewCategory, InterviewType } from '@/pages/app/team/recruitment/types';

export const CONTENT_LANGUAGES = [
  { id: '3', code: 'en', label: 'English' },
  { id: '1', code: 'fr', label: 'French' },
  { id: '2', code: 'nl', label: 'Dutch' },
  { id: '4', code: 'es', label: 'Spanish' },
];

export const langIdOf = (code: string): string => CONTENT_LANGUAGES.find((l) => l.code === code)?.id ?? code;
export const langLabelOf = (code: string): string => CONTENT_LANGUAGES.find((l) => l.code === code)?.label ?? code;

export const INTERVIEW_TYPE_KEY: Record<InterviewType, string> = {
  phone: 'INTERVIEWS.TYPE.PHONE',
  on_site: 'INTERVIEWS.TYPE.ON_SITE',
  video: 'INTERVIEWS.TYPE.VIDEO',
};

export const INTERVIEW_CATEGORY_KEY: Record<InterviewCategory, string> = {
  exploratory: 'INTERVIEWS.CATEGORY.EXPLORATORY',
  technical_case: 'INTERVIEWS.CATEGORY.TECHNICAL_CASE',
  trial: 'INTERVIEWS.CATEGORY.TRIAL',
};
