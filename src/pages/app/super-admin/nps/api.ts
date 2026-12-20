import apiV3 from '@/api/v3';
import {
  NpsAccountOption,
  NpsAdminFilters,
  NpsAssignee,
  NpsComment,
  NpsDetractorsResponse,
  NpsEngagement,
  NpsNote,
  NpsScoreHistory,
  NpsScoreResponse,
  NpsSettings,
  Paginated,
} from './types';

const buildQuery = (filters: NpsAdminFilters): string => {
  const params = new URLSearchParams();
  if (filters.from) params.append('from', filters.from);
  if (filters.to) params.append('to', filters.to);
  if (filters.role) params.append('role', filters.role);
  if (filters.account_id) params.append('account_id', String(filters.account_id));
  if (filters.category) params.append('category', filters.category);
  if (filters.followup_status) params.append('followup_status', filters.followup_status);
  if (filters.bucket) params.append('bucket', filters.bucket);
  if (filters.page) params.append('page', String(filters.page));
  if (filters.per_page) params.append('per_page', String(filters.per_page));
  return params.toString();
};

export const getNpsScore = async (filters: NpsAdminFilters): Promise<NpsScoreResponse> => {
  const { response } = await apiV3<NpsScoreResponse>(`v3/super-admin/nps/score?${buildQuery(filters)}`);
  return response;
};

export const getNpsComments = async (filters: NpsAdminFilters): Promise<Paginated<NpsComment>> => {
  const { response } = await apiV3<Paginated<NpsComment>>(`v3/super-admin/nps/comments?${buildQuery(filters)}`);
  return response;
};

export const getNpsDetractors = async (filters: NpsAdminFilters): Promise<NpsDetractorsResponse> => {
  const { response } = await apiV3<NpsDetractorsResponse>(`v3/super-admin/nps/detractors?${buildQuery(filters)}`);
  return response;
};

export const getNpsEngagement = async (filters: NpsAdminFilters): Promise<NpsEngagement> => {
  const { response } = await apiV3<NpsEngagement>(`v3/super-admin/nps/engagement?${buildQuery(filters)}`);
  return response;
};

export const getNpsAccounts = async (q?: string): Promise<NpsAccountOption[]> => {
  const suffix = q ? `?q=${encodeURIComponent(q)}` : '';
  const { response } = await apiV3<{ accounts: NpsAccountOption[] }>(`v3/super-admin/nps/accounts${suffix}`);
  return response.accounts;
};

export const updateNpsFollowup = async (responseId: number, followupStatus: string, comment: string): Promise<void> => {
  await apiV3(`v3/super-admin/nps/responses/${responseId}/followup`, {
    method: 'PATCH',
    body: JSON.stringify({ followup_status: followupStatus, comment }),
  });
};

export const updateNpsScore = async (responseId: number, score: number, reason?: string): Promise<void> => {
  await apiV3(`v3/super-admin/nps/responses/${responseId}/score`, {
    method: 'PATCH',
    body: JSON.stringify({ score, reason: reason || null }),
  });
};

export const getNpsScoreHistory = async (responseId: number): Promise<NpsScoreHistory> => {
  const { response } = await apiV3<NpsScoreHistory>(`v3/super-admin/nps/responses/${responseId}/score-history`);
  return response;
};

export const getNpsAssignees = async (): Promise<NpsAssignee[]> => {
  const { response } = await apiV3<{ assignees: NpsAssignee[] }>('v3/super-admin/nps/assignees');
  return response.assignees;
};

export const reassignNpsResponse = async (
  responseId: number,
  assigneeType: 'cx' | 'sales',
  assigneeId: number,
): Promise<void> => {
  await apiV3(`v3/super-admin/nps/responses/${responseId}/assignee`, {
    method: 'PATCH',
    body: JSON.stringify({ assignee_type: assigneeType, assignee_id: assigneeId }),
  });
};

export const getNpsNotes = async (responseId: number): Promise<NpsNote[]> => {
  const { response } = await apiV3<{ notes: NpsNote[] }>(`v3/super-admin/nps/responses/${responseId}/notes`);
  return response.notes;
};

export const addNpsNote = async (responseId: number, comment: string): Promise<void> => {
  await apiV3(`v3/super-admin/nps/responses/${responseId}/notes`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  });
};

export const getNpsSettings = async (): Promise<NpsSettings> => {
  const { response } = await apiV3<NpsSettings>('v3/super-admin/nps/settings');
  return response;
};

export const putNpsSettings = async (settings: Partial<NpsSettings>): Promise<NpsSettings> => {
  const { response } = await apiV3<NpsSettings>('v3/super-admin/nps/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
  return response;
};

export const deleteNpsResponse = async (id: number, reason?: string): Promise<void> => {
  await apiV3(`v3/super-admin/nps/responses/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason: reason || null }),
  });
};

export const toggleNpsEnabled = async (enabled: boolean): Promise<{ enabled: boolean }> => {
  const { response } = await apiV3<{ enabled: boolean }>('v3/super-admin/nps/enabled', {
    method: 'PUT',
    body: JSON.stringify({ enabled }),
  });
  return response;
};

export const downloadNpsExport = async (filters: NpsAdminFilters): Promise<void> => {
  const { response } = await apiV3<Blob>(`v3/super-admin/nps/comments/export?${buildQuery(filters)}`, {
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(response);
  const link = document.createElement('a');
  link.href = url;
  link.download = `nps-comments-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
