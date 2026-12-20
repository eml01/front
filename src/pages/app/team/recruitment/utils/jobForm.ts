import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { JobContentValues, LangContent } from '@/pages/app/team/recruitment/types/jobs';

export const codeOfLangId = (id: string | null | undefined): string =>
  CONTENT_LANGUAGES.find((l) => l.id === id)?.code ?? CONTENT_LANGUAGES[0].code;

export const emptyLangContent = (): LangContent => ({
  title: '',
  description: '',
  requirements: '',
  responsibilities: '',
  benefits: '',
  conclusion: '',
});

export const emptyJobContent = (): JobContentValues => ({
  description: '',
  requirements: '',
  responsibilities: '',
  benefits: '',
  conclusion: '',
});
