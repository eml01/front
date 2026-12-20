import api from '@/api';
import { ExternalToken } from '../types';

export const getExternalTokens = async () => {
  const { response } = await api<{ data: ExternalToken[] }>(`settings/external-tokens`);
  return response.data;
};

export const revokeExternalToken = async (tokenId: string) => {
  const { response } = await api<null>(`settings/external-tokens/${tokenId}`, {
    method: 'DELETE',
  });
  return response;
};
