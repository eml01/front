import apiV3 from '@/api/v3';
import { IComplianceSettings } from '../types';

export const getComplianceSettings = async (): Promise<IComplianceSettings> => {
  const { response } = await apiV3<{ settings: IComplianceSettings }>('v3/compliance/settings');
  return response.settings;
};

export const updateComplianceSettings = async (payload: IComplianceSettings): Promise<IComplianceSettings> => {
  const { response } = await apiV3<{ settings: IComplianceSettings }>('v3/compliance/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return response.settings;
};

export const sendComplianceTestEmail = async (
  recipients: string[],
): Promise<{ sent_to: string[] }> => {
  const { response } = await apiV3<{ sent_to: string[] }>(
    'v3/compliance/settings/test-email',
    {
      method: 'POST',
      body: JSON.stringify({ recipients }),
    },
  );
  return response;
};
