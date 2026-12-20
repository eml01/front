import api from '@/api';
import { V4Contract, V4ManageContractPayload } from '@/pages/app/documents/contracts/types/contracts.types';
import { V4DocumentVariables } from '../../types/index.types';

export type GetContractsParams = {
  userRecordId?: string;
  q?: string;
  active?: boolean;
  signed?: boolean;
  sort_by?: 'id' | 'first_name' | 'starts_at' | 'ends_at' | 'sent_at' | 'sign_date' | 'date_created';
  sort_direction?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
  sectionId?: string;
};

export type GetContractsResponse = {
  data: V4Contract[];
  meta: {
    total: number;
    total_pages: number;
  };
};

export const getContracts = async (params: GetContractsParams) => {
  const queryParams = new URLSearchParams();

  if (params.userRecordId) queryParams.append('userRecordId', params.userRecordId);
  if (params.q) queryParams.append('q', params.q);
  if (params.active !== undefined) queryParams.append('active', params.active ? '1' : '0');
  if (params.signed !== undefined) queryParams.append('signed', params.signed ? '1' : '0');
  if (params.sort_by) queryParams.append('sort_by', params.sort_by);
  if (params.sort_direction) queryParams.append('sort_direction', params.sort_direction);
  if (params.page) queryParams.append('page', String(params.page));
  if (params.per_page) queryParams.append('per_page', String(params.per_page));
  if (params.sectionId) queryParams.append('sectionId', params.sectionId);

  if (typeof window !== 'undefined') {
    window.history.replaceState(null, '', `?${queryParams.toString()}`);
  }

  const { response } = await api<GetContractsResponse>(`documents/contracts?${queryParams.toString()}`);
  return response;
};

// side-effect-free variant for overlap checks (getContracts rewrites
// the URL query string as it is tied to the list page)
export const getUserContracts = async (userRecordId: string) => {
  const { response } = await api<GetContractsResponse>(`documents/contracts?userRecordId=${userRecordId}&per_page=100`);
  return response.data;
};

export const getContract = async (contractId: string) => {
  const { response } = await api<{ data: V4Contract }>(`documents/contracts/${contractId}`);
  return response.data;
};

export const sendContract = async (contractId: string) => {
  const { response } = await api(`documents/contracts/${contractId}/send`, { method: 'POST' });
  return response;
};

export const resendContract = async (contractIds: string[]) => {
  const { response } = await api(`documents/contracts/resend`, {
    method: 'POST',
    body: JSON.stringify({ ids: contractIds }),
  });
  return response;
};

export const createContract = async (payload: V4ManageContractPayload) => {
  const { response } = await api<{ data: V4Contract }>(`documents/contracts`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
};

export const editContract = async (contractId: string, payload: V4ManageContractPayload) => {
  const { response } = await api(`documents/contracts/${contractId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const deleteContract = async (contractId: string) => {
  const { response } = await api(`documents/contracts/${contractId}`, { method: 'DELETE' });
  return response;
};

export const regenerateContract = async (contractId: string) => {
  const { response } = await api(`documents/contracts/${contractId}/regenerate`, { method: 'POST' });
  return response;
};

export const getUploadedFilePreviews = async (documentFileId: string) => {
  const { response } = await api<{ data: { id: string; url: string; images: string[] } }>(
    `documents/uploaded-files/${documentFileId}/previews`,
    // bypass the HTTP cache: a reused DocumentFile id must not return a
    // previous upload's (stale) preview image URLs
    { cache: 'no-store' },
  );
  return response.data;
};

export const getContractVariables = async () => {
  const { response } = await api<{ data: V4DocumentVariables }>('documents/contract/variables');
  return response.data;
};
