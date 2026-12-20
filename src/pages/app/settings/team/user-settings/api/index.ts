import api from '@/api';
import { UpdateUserSettingsPayload, UserSettingsResponse } from '../types';

export const getUserSettings = async (settingName: string) => {
  const { response } = await api<UserSettingsResponse>(`settings/team/user-settings/${settingName}`);
  return response.data;
};

export const updateUserSettings = async (settingName: string, payload: UpdateUserSettingsPayload) => {
  await api(`settings/team/user-settings/${settingName}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
};
