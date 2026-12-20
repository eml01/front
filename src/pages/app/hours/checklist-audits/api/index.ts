import api from '@/api';
import { ChecklistAuditsResponse, GetChecklistAuditsParams } from '../types';

export const getChecklistAudits = async (params?: GetChecklistAuditsParams) => {
  const queryParams = new URLSearchParams();

  if (params?.page) queryParams.append('page', String(params.page));
  if (params?.perPage) queryParams.append('perPage', String(params.perPage));
  if (params?.status) queryParams.append('status', params.status);
  if (params?.shiftId) queryParams.append('shiftId', params.shiftId);
  if (params?.from) queryParams.append('from', params.from);
  if (params?.to) queryParams.append('to', params.to);
  if (params?.recordId) queryParams.append('recordId', params.recordId);

  const queryString = queryParams.toString();
  const url = queryString ? `checklists/audits?${queryString}` : `checklists/audits`;

  const { response } = await api<ChecklistAuditsResponse>(url);
  return response;
};
