import api from '@/api';
import {
  GetPendingRegistrationsParams,
  GetRegistrationAuditsParams,
  LinkRegistrationPayload,
  UpdateRegistrationEmailPayload,
  V4PendingRegistration,
  V4PendingRegistrationAuditsResponse,
  V4PendingRegistrationsResponse,
} from '../types';

export const getPendingRegistrations = async (params: GetPendingRegistrationsParams = {}) => {
  const query = new URLSearchParams();
  if (params.type) {
    query.append('type', params.type);
  }
  if (params.recordId) {
    query.append('recordId', params.recordId);
  }
  if (params.page) {
    query.append('page', String(params.page));
  }
  const { response } = await api<V4PendingRegistrationsResponse>(`users/pending-registrations?${query.toString()}`);
  return response;
};

export const sendRegistrationForm = async (hash: string) => {
  const { response } = await api<{ data: V4PendingRegistration }>(`users/pending-registrations/${hash}/send`, {
    method: 'POST',
  });
  return response.data;
};

export const updateRegistrationEmail = async (hash: string, payload: UpdateRegistrationEmailPayload) => {
  const { response } = await api<{ data: V4PendingRegistration }>(`users/pending-registrations/${hash}/email`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const linkRegistrationToUser = async (hash: string, payload: LinkRegistrationPayload) => {
  const { response } = await api<{ data: V4PendingRegistration }>(`users/pending-registrations/${hash}/link`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const completePendingRegistration = async (hash: string) => {
  await api<null>(`users/pending-registrations/${hash}/complete`, { method: 'POST' });
};

export const restorePendingRegistration = async (hash: string) => {
  const { response } = await api<{ data: V4PendingRegistration }>(`users/pending-registrations/${hash}/restore`, {
    method: 'POST',
  });
  return response.data;
};

export const reopenPendingRegistration = async (hash: string) => {
  const { response } = await api<{ data: V4PendingRegistration }>(`users/pending-registrations/${hash}/reopen`, {
    method: 'POST',
  });
  return response.data;
};

export const deletePendingRegistration = async (hash: string) => {
  await api<null>(`users/pending-registrations/${hash}`, { method: 'DELETE' });
};

export const getRegistrationAudits = async (hash: string, params: GetRegistrationAuditsParams = {}) => {
  const query = new URLSearchParams();
  if (params.page) {
    query.append('page', String(params.page));
  }
  if (params.perPage) {
    query.append('perPage', String(params.perPage));
  }
  if (params.event) {
    query.append('event', params.event);
  }
  if (params.from) {
    query.append('from', params.from);
  }
  if (params.to) {
    query.append('to', params.to);
  }
  const queryString = query.toString();
  const { response } = await api<V4PendingRegistrationAuditsResponse>(
    `users/pending-registrations/${hash}/audits${queryString ? `?${queryString}` : ''}`,
  );
  return response;
};
