import api from '@/api';
import { AccountMrrResponse, AccountMrrUpdatePayload } from '../types';

export const getAccountMrr = async (accountId: string) => {
  const { response } = await api<{ data: AccountMrrResponse[] }>(`analytics/financial/accounts/${accountId}/mrr`);
  return response.data;
};

export const updateAccountMrr = async (accountId: string, payload: AccountMrrUpdatePayload) => {
  const { response } = await api<null>(`analytics/financial/accounts/${accountId}/mrr`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};

export const enableSmartAnalytics = async (accountId: string) => {
  const { response } = await api<null>(`analytics/smart/activateForAccounts`, {
    method: 'POST',
    body: JSON.stringify({ accounts: [accountId] }),
  });

  return response;
};
