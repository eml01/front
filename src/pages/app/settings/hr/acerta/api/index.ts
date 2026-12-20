import api from '@/api';
import {
  AcertaOptions,
  UpdateAcertaSettingsPayload,
  V4AcertaSettings,
} from '../types';

export const getAcertaOptions = async () => {
  const { response } = await api<{ data: AcertaOptions }>('acerta/options');
  return response.data;
};

export const getAcertaSettings = async () => {
  const { response } = await api<{ data: V4AcertaSettings }>('settings/acerta');
  return response.data;
};

export const updateAcertaSettings = async (payload: UpdateAcertaSettingsPayload) => {
  const { response } = await api<V4AcertaSettings>('settings/acerta', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};
