import recruitmentApi from '@/api/recruitment';
import { Wrapped } from '@/pages/app/team/recruitment/types';

export type CareersMode = 'company' | 'jobs';

/** Une langue de la page publique, remplie par traduction automatique. */
export type CareersTranslation = {
  languageId: string;
  tagline: string | null;
  sector: string | null;
  hqAddress: string | null;
  companyAbout: string | null;
  updatedAt: string | null;
};

export type CareersSettings = {
  careersMode: CareersMode;
  careersSubdomain: string | null;
  /** Adresse publique reelle de la page, calculee par l'API selon l'environnement. */
  publicUrl?: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  accentColor: string | null;
  backgroundColor: string | null;
  textColor: string | null;
  logoUrl: string | null;
  /** Logo du compte Shyfter, replacement quand aucun logo carrieres n'a ete televerse. */
  companyLogoUrl: string | null;
  heroUrl: string | null;
  /** Le salaire voyage-t-il avec une offre publiee (affiche, annonce imprimable). */
  showSalary: boolean;
  replyToEmail: string | null;
  companyName: string | null;
  /** Langue dans laquelle les textes ci-dessous sont ecrits: la source des traductions. */
  languageCode: string | null;
  companyAbout: string | null;
  tagline: string | null;
  sector: string | null;
  foundedYear: number | null;
  hqAddress: string | null;
  websiteUrl: string | null;
  linkedinUrl: string | null;
  legalUrl: string | null;
  privacyUrl: string | null;
  translations?: CareersTranslation[];
};

export type CareersSettingsPayload = {
  careersMode: CareersMode;
  careersSubdomain?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  replyToEmail?: string;
  companyAbout?: string;
  tagline?: string;
  sector?: string;
  foundedYear?: number | null;
  hqAddress?: string;
  websiteUrl?: string;
  linkedinUrl?: string;
  legalUrl?: string;
  privacyUrl?: string;
  showSalary?: boolean;
  logo?: File | null;
  hero?: File | null;
};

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

type CareersSettingsResource = Partial<CareersSettings> & { careersMode?: string | null };

const mapSettings = (r: CareersSettingsResource): CareersSettings => ({
  careersMode: r.careersMode === 'company' ? 'company' : 'jobs',
  careersSubdomain: r.careersSubdomain ?? null,
  primaryColor: r.primaryColor ?? null,
  secondaryColor: r.secondaryColor ?? null,
  accentColor: r.accentColor ?? null,
  backgroundColor: r.backgroundColor ?? null,
  textColor: r.textColor ?? null,
  logoUrl: absoluteAsset(r.logoUrl),
  companyLogoUrl: absoluteAsset(r.companyLogoUrl),
  heroUrl: absoluteAsset(r.heroUrl),
  showSalary: r.showSalary ?? true,
  replyToEmail: r.replyToEmail ?? null,
  companyName: r.companyName ?? null,
  languageCode: r.languageCode ?? null,
  companyAbout: r.companyAbout ?? null,
  tagline: r.tagline ?? null,
  sector: r.sector ?? null,
  foundedYear: r.foundedYear ?? null,
  hqAddress: r.hqAddress ?? null,
  websiteUrl: r.websiteUrl ?? null,
  linkedinUrl: r.linkedinUrl ?? null,
  legalUrl: r.legalUrl ?? null,
  privacyUrl: r.privacyUrl ?? null,
  translations: r.translations ?? [],
});

export const getCareersSettings = async (departmentId: string): Promise<CareersSettings> => {
  const { response } = await recruitmentApi<Wrapped<CareersSettingsResource>>(`${departmentId}/careers-settings`);
  return mapSettings(response.data);
};

export const updateCareersSettings = async (
  departmentId: string,
  payload: CareersSettingsPayload,
): Promise<CareersSettings> => {
  const form = new FormData();
  const { logo, hero, foundedYear, ...fields } = payload;

  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined) form.append(key, value === null ? '' : String(value));
  });
  if (foundedYear !== undefined) form.append('foundedYear', foundedYear === null ? '' : String(foundedYear));
  if (logo) form.append('logo', logo);
  if (hero) form.append('hero', hero);

  const { response } = await recruitmentApi<Wrapped<CareersSettingsResource>>(`${departmentId}/careers-settings`, {
    method: 'POST',
    body: form,
  });
  return mapSettings(response.data);
};

/**
 * Traduit la page entreprise dans les langues demandees. L'API ignore la
 * langue source du compte, donc on peut lui passer toutes les langues.
 */
export const translateCareersPage = async (
  departmentId: string,
  targetLanguageIds: string[],
): Promise<CareersSettings> => {
  const { response } = await recruitmentApi<Wrapped<CareersSettingsResource>>(
    `${departmentId}/translate/careers-page`,
    { method: 'POST', body: JSON.stringify({ targetLanguageIds }) },
  );
  return mapSettings(response.data);
};

export type CareersTranslationPayload = {
  tagline?: string;
  sector?: string;
  hqAddress?: string;
  companyAbout?: string;
};

/** Corrige une langue a la main, sans toucher au texte source. */
export const updateCareersTranslation = async (
  departmentId: string,
  languageId: string,
  payload: CareersTranslationPayload,
): Promise<CareersSettings> => {
  const { response } = await recruitmentApi<Wrapped<CareersSettingsResource>>(
    `${departmentId}/careers-settings/translations/${languageId}`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
  return mapSettings(response.data);
};

export type SlugAvailability = {
  slug: string;
  available: boolean;
  suggestion: string;
};

export const checkCareersSlug = async (departmentId: string, slug: string): Promise<SlugAvailability> => {
  const { response } = await recruitmentApi<Wrapped<SlugAvailability>>(
    `${departmentId}/careers-settings/check-slug?slug=${encodeURIComponent(slug)}`,
  );
  return response.data;
};

export const setHeroFromUrl = async (departmentId: string, url: string): Promise<CareersSettings> => {
  const { response } = await recruitmentApi<Wrapped<CareersSettingsResource>>(
    `${departmentId}/careers-settings/hero-from-url`,
    { method: 'POST', body: JSON.stringify({ url }) },
  );
  return mapSettings(response.data);
};
