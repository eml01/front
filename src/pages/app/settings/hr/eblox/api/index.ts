import api from '@/api';
import { EbloxContractsExportResponse, UpdateEbloxSettingsPayload, V4EbloxSettings } from '../types';

export const getEbloxSettings = async () => {
  const { response } = await api<{ data: V4EbloxSettings }>('settings/eblox');
  return response.data;
};

export const updateEbloxSettings = async (payload: UpdateEbloxSettingsPayload) => {
  const { response } = await api<{ data: V4EbloxSettings }>('settings/eblox', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const sendEbloxContracts = async () => {
  const { response } = await api<{ data: EbloxContractsExportResponse }>('settings/eblox/contracts', {
    method: 'POST',
  });
  return response.data;
};
