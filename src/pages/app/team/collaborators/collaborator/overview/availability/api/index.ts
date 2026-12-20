import apiV3 from '@/api/v3';
import { CreateUnavailabilityPayload } from '../types';

export const createUnavailability = async (userId: string, payload: CreateUnavailabilityPayload) => {
  const { response } = await apiV3<any>(`v3/users/${userId}/availability`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
};
