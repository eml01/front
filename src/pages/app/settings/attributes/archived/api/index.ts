import api from '@/api';
import { ArchivedAttribute, ArchivedResource, PaginatedResponse } from '../types';

const buildQueryString = (params: Record<string, string | number | undefined>) => {
  const entries = Object.entries(params).filter(([, value]) => value !== undefined && value !== '');
  return entries.map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`).join('&');
};

export const getArchivedResources = async (
  page: number,
  perPage: number,
  search?: string,
): Promise<PaginatedResponse<ArchivedResource>> => {
  const qs = buildQueryString({ page, perPage, search });
  const { response } = await api<PaginatedResponse<ArchivedResource>>(`attributes/archived?${qs}`);
  return response;
};

export const getArchivedRecords = async (
  resourceId: string,
  page: number,
  perPage: number,
  search?: string,
): Promise<PaginatedResponse<ArchivedAttribute>> => {
  const qs = buildQueryString({ page, perPage, search });
  const { response } = await api<PaginatedResponse<ArchivedAttribute>>(
    `attributes/${resourceId}/records/archived?${qs}`,
  );
  return response;
};

export const restoreCategory = async (categoryId: string) => {
  const { response } = await api<unknown>(`attributes/${categoryId}/restore`, {
    method: 'POST',
  });
  return response;
};

export const restoreRecord = async (resourceId: string, recordId: string) => {
  const { response } = await api<unknown>(`attributes/${resourceId}/records/${recordId}/restore`, {
    method: 'POST',
  });
  return response;
};
