export interface IAiUsage {
  id: string;
  date: number | string;
  process_time: number;
  tokens: number;
  data?: string; // Markdown content of the generated report
  status?: string;
  created_at?: string;
  pdf_url?: string;
  markdown_url?: string;
}

export interface AiReport {
  account_id: string;
  created_at: string;
  created_by: string;
  data: string;
  department_id: string;
  id: string;
  prompt: string;
  recipients: string[];
  recurring: boolean;
  recurring_count: number;
  recurring_days: string[];
  recurring_end: string | null;
  recurring_period: AiReportRecurringPeriod;
  title: string;
  updated_at: string;
  pending?: boolean;
}

export interface AiReportDetailsResponse {
  report: Partial<AiReport> & { id: string };
  usages: IAiUsage[];
}

export type AiReportRecurringPeriod = 'day' | 'week' | 'month' | 'year';
