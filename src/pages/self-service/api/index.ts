import api from '@/api';
import { SelfServiceSubmitPayload, V4SelfServiceForm } from '../types';

export const getSelfServiceForm = async (hash: string) => {
  const { response } = await api<V4SelfServiceForm>(`self-service/${hash}`, { isPublic: true });
  return response;
};

export const submitSelfServiceForm = async (hash: string, payload: SelfServiceSubmitPayload) => {
  await api<null>(`self-service/${hash}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    isPublic: true,
  });
};
