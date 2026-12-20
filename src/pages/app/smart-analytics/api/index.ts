import api from '@/api';
import { DateLevel, V4AccountsForUser } from '../types';

export const getSmartAnalytics = async <T>(
  slug: string,
  startDate: string,
  endDate: string,
  dateLevel: DateLevel,
  accountIds: string[],
  departmentIds?: string[],
  sectionIds?: string[],
) => {
  const groupByKeys: { [key in DateLevel]: string } = {
    date: 'daily',
    week: 'weekly',
    month: 'monthly',
    year: 'yearly',
  };

  const params = new URLSearchParams({
    from: startDate,
    to: endDate,
    groupBy: groupByKeys[dateLevel],
  });

  accountIds.forEach((accountId) => params.append('accounts[]', accountId));
  departmentIds?.forEach((departmentId) => params.append('departments[]', departmentId));
  sectionIds?.forEach((sectionId) => params.append('sections[]', sectionId));

  const { response } = await api<{ data: T }>(`analytics/smart/${slug}?${params.toString()}`);
  return response.data;
};

export const getAccountsForUser = async () => {
  const { response } = await api<{ data: V4AccountsForUser }>(
    `analytics/smart/user/accounts?includeDepartments=1&includeDepartmentsSections=1`,
  );
  return response.data;
};

export type RebuildDispatchResponse = {
  batchId: string;
  totalJobs: number;
  accountsCount: number;
  count: number;
  maxPerDay: number;
};

export type RebuildInfoResponse = {
  count: number;
  maxPerDay: number;
  remaining: number;
  isActive: boolean;
  activeBatchId: string | null;
};

export type RebuildStatusResponse = {
  batchId: string;
  totalJobs: number;
  pendingJobs: number;
  failedJobs: number;
  processedJobs: number;
  progress: number;
  finished: boolean;
  cancelled: boolean;
};

export const dispatchRebuildSmartAnalytics = async () => {
  const { response } = await api<RebuildDispatchResponse>(`analytics/smart/rebuild`, {
    method: 'POST',
  });
  return response;
};

export const getRebuildSmartAnalyticsStatus = async (batchId: string) => {
  const { response } = await api<RebuildStatusResponse>(`analytics/smart/rebuild/${batchId}/status`);
  return response;
};

export const getRebuildSmartAnalyticsInfo = async () => {
  const { response } = await api<RebuildInfoResponse>(`analytics/smart/rebuild/info`);
  return response;
};
