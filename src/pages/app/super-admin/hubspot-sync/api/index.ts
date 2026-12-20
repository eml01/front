import api from '@/api';
import { HubSpotAccountLinksPayload, HubSpotAccountLinksResponse, HubSpotHealthResponse } from '../types';

export const getHubSpotHealth = async (): Promise<HubSpotHealthResponse> => {
  const { response } = await api<HubSpotHealthResponse>('hubspot/health');

  return response;
};

export const linkHubSpotAccount = async (
  accountId: number,
  payload: HubSpotAccountLinksPayload,
): Promise<HubSpotAccountLinksResponse> => {
  const { response } = await api<HubSpotAccountLinksResponse>(`hubspot/accounts/${accountId}/links`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};
