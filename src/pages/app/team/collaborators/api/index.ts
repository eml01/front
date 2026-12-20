import api from '@/api';
import apiV3 from '@/api/v3';
import { DownloadUsersPayload, DownloadUsersResponse, UserResponse, UsersResponse } from '../types';

export const downloadUsers = async (payload: DownloadUsersPayload) => {
  const { response } = await api<DownloadUsersResponse>(`operations/export-users `, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
};

export const getUsers = async (sectionId?: string) => {
  const { response } = await apiV3<UsersResponse>(`v3/users?${sectionId ? `&sectionId=${sectionId}` : ''}`);
  return response;
};

export const syncUpdatePro = async () => {
  const { response } = await api(`update-pro/employees/pull`, {
    method: 'POST',
  });

  return response;
};

export const getUser = async (userId: string) => {
  const { response } = await apiV3<UserResponse>(`v3/users/${userId}`);
  return response;
};

export const getSocialSecretary = async (): Promise<string | null> => {
  const { response } = await api<{ hrPartner: string } | null>('user/social-secretary');
  return response?.hrPartner ?? null;
};

export const importFromSocialSecretary = async (hrPartner: string): Promise<{ message: string }> => {
  const { response } = await api<{ message: string }>('user/social-secretary/import', {
    method: 'POST',
    body: JSON.stringify({ hrPartner }),
  });
  return response;
};
