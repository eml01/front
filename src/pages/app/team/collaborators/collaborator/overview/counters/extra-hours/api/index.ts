import apiV3 from '@/api/v3';
import { UpdateCounterPayload, V4UserCounters } from '../types';

export const exportUserCounters = async (userId: string) => {
  const { response } = await apiV3<Blob>(`v3/users/${userId}/counters/export`, {
    method: 'GET',
    responseType: 'blob',
  });
  return response;
};

export const getUserCounters = async (userId: string) => {
  const { response } = await apiV3<V4UserCounters>(`v3/users/${userId}/counters`, {
    method: 'GET',
  });
  return response;
};

export const populateUserCounters = async (userId: string) => {
  const { response } = await apiV3<null>(`v3/users/${userId}/counters/populate`, {
    method: 'POST',
  });
  return response;
};

export const updateCounter = async (userId: string, payload: UpdateCounterPayload) => {
  const { response } = await apiV3<V4UserCounters>(`v3/users/${userId}/counters`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
};

export const deleteCounter = async (userId: string, counterId: number) => {
  const { response } = await apiV3<V4UserCounters>(`v3/users/${userId}/counters/${counterId}`, {
    method: 'DELETE',
  });
  return response;
};
