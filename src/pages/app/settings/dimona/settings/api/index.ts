import api from '@/api';
import {
  IDimonaVerificationSettings,
  IDimonaVerificationSettingsPayload,
  IDimonaVerificationTestEmailResult,
} from '../types';

export const getDimonaVerificationSettings = async (): Promise<IDimonaVerificationSettings> => {
  const { response } = await api<{ data: IDimonaVerificationSettings }>('dimonas/verification/settings');
  return response.data;
};

export const updateDimonaVerificationSettings = async (
  payload: IDimonaVerificationSettingsPayload,
): Promise<IDimonaVerificationSettings> => {
  const { response } = await api<{ data: IDimonaVerificationSettings }>('dimonas/verification/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const sendDimonaVerificationTestEmail = async (
  recipients: string[],
): Promise<IDimonaVerificationTestEmailResult> => {
  const { response } = await api<IDimonaVerificationTestEmailResult>('dimonas/verification/test-email', {
    method: 'POST',
    body: JSON.stringify({ recipients }),
  });
  return response;
};
