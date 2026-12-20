import recruitmentApi from '@/api/recruitment';
import { TrialInvitationView, Wrapped } from '@/pages/app/team/recruitment/types';

/** Le contrat dans une langue, traduit par IA puis corrigeable a la main. */
export type TrialContractTranslation = {
  languageId: string;
  contractTemplate: string | null;
  updatedAt: string | null;
};

export type TrialSettings = {
  trialEnabled: boolean;
  contractTemplate: string | null;
  isDefaultTemplate?: boolean;
  defaultDurationMinutes: number;
  requiredInfo: string[];
  /** Langue dans laquelle le contrat source est ecrit. */
  languageCode?: string | null;
  translations?: TrialContractTranslation[];
};

export type ProposeTrialPayload = {
  slots: string[];
  durationMinutes?: number;
  location?: string | null;
  message?: string | null;
  requiresSignature?: boolean;
};

export const getTrialSettings = async (departmentId: string): Promise<TrialSettings> => {
  const { response } = await recruitmentApi<Wrapped<TrialSettings>>(`${departmentId}/trial-settings`);
  return response.data;
};

export const updateTrialSettings = async (
  departmentId: string,
  payload: Partial<TrialSettings>,
): Promise<TrialSettings> => {
  const { response } = await recruitmentApi<Wrapped<TrialSettings>>(`${departmentId}/trial-settings`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
};

/** Traduit le contrat source dans les langues demandees. */
export const translateTrialContract = async (departmentId: string, targetLanguageIds: string[]): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/translate/trial-contract`, {
    method: 'POST',
    body: JSON.stringify({ targetLanguageIds }),
  });
};

/** Corrige une langue a la main, sans toucher au contrat source. */
export const updateTrialContractTranslation = async (
  departmentId: string,
  languageId: string,
  contractTemplate: string | null,
): Promise<TrialSettings> => {
  const { response } = await recruitmentApi<Wrapped<TrialSettings>>(
    `${departmentId}/trial-settings/translations/${languageId}`,
    { method: 'POST', body: JSON.stringify({ contractTemplate }) },
  );
  return response.data;
};

export const proposeTrial = async (
  departmentId: string,
  applicationId: string,
  payload: ProposeTrialPayload,
): Promise<{ invitation: TrialInvitationView; emailSent: boolean }> => {
  const { response } = await recruitmentApi<{ data: TrialInvitationView; meta?: { emailSent?: boolean } }>(
    `${departmentId}/applications/${applicationId}/trial-invitations`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
  return { invitation: response.data, emailSent: !!response.meta?.emailSent };
};

export const cancelTrial = async (departmentId: string, applicationId: string, trialId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/applications/${applicationId}/trial-invitations/${trialId}`, {
    method: 'DELETE',
  });
};

export const getTrialEmailPreview = async (departmentId: string): Promise<{ subject: string; html: string }> => {
  const { response } = await recruitmentApi<Wrapped<{ subject: string; html: string }>>(
    `${departmentId}/trial-settings/email-preview`,
  );
  return response.data;
};

export const getTrialContractPreview = async (
  departmentId: string,
  contractTemplate: string | null,
): Promise<{ html: string }> => {
  const { response } = await recruitmentApi<Wrapped<{ html: string }>>(
    `${departmentId}/trial-settings/contract-preview`,
    { method: 'POST', body: JSON.stringify({ contractTemplate }) },
  );
  return response.data;
};
