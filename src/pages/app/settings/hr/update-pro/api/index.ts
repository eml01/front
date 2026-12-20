import api from '@/api';
import { UpdateUpdateProSettingsPayload, V4UpdateProSettings } from '../types';

export const getUpdateProSettings = async () => {
  const { response } = await api<V4UpdateProSettings>('update-pro/settings');

  return response;
};

export const updateUpdateProSettings = async (payload: UpdateUpdateProSettingsPayload) => {
  const { response } = await api<V4UpdateProSettings>('update-pro/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  return response;
};
