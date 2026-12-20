import recruitmentApi from '@/api/recruitment';
import { JobAnalyticsRow } from '@/pages/app/team/recruitment/types';
import { AnalyticsParams, JobAnalyticsResource } from '../types/analytics';

export const listJobAnalytics = async (
  departmentId: string,
  params: AnalyticsParams = {},
): Promise<JobAnalyticsRow[]> => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.append(k, String(v));
  });
  const qs = q.toString();
  const { response } = await recruitmentApi<{ data: JobAnalyticsResource[] }>(
    `${departmentId}/analytics/jobs${qs ? `?${qs}` : ''}`,
  );
  return response.data.map((r) => ({
    jobId: r.jobId,
    applicationsCount: r.applicationsCount,
    hiresCount: r.hiresCount,
    timeToFillDays: r.timeToFillDays,
    publishedAt: r.publishedAt,
    firstHireAt: r.firstHireAt,
    closedAt: r.closedAt,
  }));
};
