export type JobAnalyticsResource = {
  jobId: string;
  applicationsCount: number;
  hiresCount: number;
  timeToFillDays: number | null;
  publishedAt: string | null;
  firstHireAt: string | null;
  closedAt: string | null;
};

export type AnalyticsParams = {
  jobId?: string;
  dateFrom?: string;
  dateTo?: string;
};
