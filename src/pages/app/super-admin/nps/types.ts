export interface NpsScoreSeriesPoint {
  bucket: string;
  responses: number;
  promoters: number;
  detractors: number;
  displays: number;
  dismissed: number;
  snoozed: number;
  score: number | null;
}

export interface NpsScoreResponse {
  from: string | null;
  to: string | null;
  bucket: string;
  min_sample: number;
  total: number;
  below_threshold: boolean;
  overall_score: number | null;
  series: NpsScoreSeriesPoint[];
}

export interface NpsComment {
  id: number;
  score: number;
  original_score: number | null;
  category: string;
  comment: string | null;
  role: string;
  primary_account_id: number;
  department_id: number | null;
  account_company: string | null;
  sales_firstname: string | null;
  cx_firstname: string | null;
  respondent_firstname: string | null;
  respondent_lastname: string | null;
  respondent_email: string | null;
  assignee_type: string | null;
  assignee_id: number | null;
  assignee_firstname: string | null;
  assignee_lastname: string | null;
  notes_count: number;
  score_changes_count: number;
  locale: string | null;
  followup_status: string;
  responded_at: string;
}

export interface NpsScoreChange {
  id: number;
  previous_score: number;
  new_score: number;
  previous_category: string;
  new_category: string;
  reason: string | null;
  created_at: string;
  author: string | null;
}

export interface NpsScoreHistory {
  original_score: number | null;
  current_score: number;
  changes: NpsScoreChange[];
}

export interface NpsNote {
  id: number;
  comment: string;
  created_at: string;
  author: string | null;
}

export interface NpsAssignee {
  type: 'cx' | 'sales';
  id: number;
  label: string;
}

export interface NpsAccountOption {
  id: number;
  company: string | null;
  email: string | null;
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface NpsDetractor {
  id: number;
  score: number;
  comment: string | null;
  role: string;
  primary_account_id: number;
  account_company: string | null;
  followup_status: string;
  responded_at: string;
}

export interface NpsDetractorsResponse {
  open: NpsDetractor[];
  open_count: number;
  avg_close_hours: number | null;
}

export interface NpsSettings {
  enabled: boolean;
  calc_window_days: number | null;
  min_sample: number;
}

export interface NpsEngagement {
  invitations: number;
  displays: number;
  answered: number;
  response_rate: number | null;
  dismissed: number;
  snoozed: number;
}

export interface NpsAdminFilters {
  from?: string;
  to?: string;
  role?: string;
  account_id?: number;
  category?: string;
  followup_status?: string;
  bucket?: 'day' | 'week' | 'month';
  page?: number;
  per_page?: number;
}
