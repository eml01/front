import api from '@/api';
import { IV4Dimona } from '@/types/dimona.model';
import { DimonaConsult } from '../types';

export const getDimonas = async (startDate: string, endDate: string, userRecordId?: string | null) => {
  const { response } = await api<{
    data: IV4Dimona[];
  }>(`dimonas?start=${startDate}&end=${endDate}${userRecordId ? `&recordId=${userRecordId}` : ''}`);
  return response.data;
};

export const getDimonasPending = async (startDate: string, endDate: string) => {
  const { response } = await api<{ data: IV4Dimona[] }>(`dimonas/pending?start=${startDate}&end=${endDate}`);
  return response.data;
};

export const getDimonasError = async (startDate: string, endDate: string, userRecordId?: string | null) => {
  const { response } = await api<{ data: IV4Dimona[] }>(
    `dimonas/errors?start=${startDate}&end=${endDate}${userRecordId ? `&userRecordId=${userRecordId}` : ''}`,
  );
  return response.data;
};

export const getDimonaConsult = async () => {
  const { response } = await api<{ data: DimonaConsult }>(`dimonas/consult/status`);
  return response.data;
};
