import api from '@/api';
import {
  CreateChecklistPayload,
  GetCheckListsParams,
  UpdateChecklistPayload,
  V4Checklist,
  V4ChecklistInstance,
  V4ChecklistResponse,
} from '../types';

export const getCheckLists = async (params?: GetCheckListsParams) => {
  const queryParams = new URLSearchParams();

  if (params?.page) queryParams.append('page', String(params.page));
  if (params?.perPage) queryParams.append('perPage', String(params.perPage));
  if (params?.q) queryParams.append('search', params.q);

  const queryString = queryParams.toString();
  const url = queryString ? `checklists/templates?${queryString}` : `checklists/templates`;

  const { response } = await api<V4ChecklistResponse>(url);
  return response;
};

export const createChecklist = async (payload: CreateChecklistPayload) => {
  const { response } = await api<null>(`checklists/templates`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};

export const updateChecklist = async (templateId: string, payload: UpdateChecklistPayload) => {
  const { response } = await api<null>(`checklists/templates/${templateId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

  return response;
};

export const deleteChecklist = async (templateId: string) => {
  const { response } = await api<null>(`checklists/templates/${templateId}`, {
    method: 'DELETE',
  });

  return response;
};

export const getChecklistByShift = async (shiftId: string): Promise<V4ChecklistInstance | null> => {
  const { response } = await api<{ data: V4ChecklistInstance | null }>(`checklists?shiftId=${shiftId}`);
  return response.data;
};
