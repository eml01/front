export type ComplianceSeverity = 'critical' | 'warning' | 'ok';

export interface IComplianceAnomalyShift {
  id: number;
  startdate: string | null;
  enddate: string | null;
  total_minutes: number;
  pause_minutes: number;
  unpaid_pause_minutes: number;
  worked_minutes: number;
}

export interface IComplianceAnomalyClockingBreak {
  id: number;
  startdate: string | null;
  enddate: string | null;
}

export interface IComplianceAnomalyClocking {
  id?: number;
  startdate: string | null;
  enddate: string | null;
  terminated: boolean;
  total_minutes: number;
  break_minutes: number;
  unpaid_break_minutes: number;
  worked_minutes: number;
  skill?: string | null;
  section?: string | null;
  attribute?: string | null;
  comment?: string | null;
  breaks?: IComplianceAnomalyClockingBreak[];
}

export interface IComplianceAnomalyDimona {
  id: number;
  type: string | null;
  period_start: string | null;
  period_end: string | null;
  sent_at: string | null;
  dimona_period_id: number | string | null;
  worker_type?: string | null;
  same_day?: boolean;
  booked_hours?: number | null;
}

export interface IComplianceAnomaly {
  code: string;
  severity: ComplianceSeverity;
  entity_type: string | null;
  entity_id: number | null;
  ressource_record_id: number | null;
  ressource_name: string | null;
  department_id: number | null;
  shift_date: string | null;
  shift: IComplianceAnomalyShift | null;
  previous_shift: IComplianceAnomalyShift | null;
  clocking: IComplianceAnomalyClocking | null;
  dimona: IComplianceAnomalyDimona | null;
  params: Record<string, unknown>;
  suggested_action: string | null;
}

export interface IComplianceRuleResult {
  code: string;
  severity: ComplianceSeverity;
  count: number;
  passed: boolean;
}

export interface IComplianceReport {
  score: number;
  period: { start: string; end: string };
  scope: {
    account_id: number;
    department_ids: number[] | null;
    ressource_record_ids: number[] | null;
  };
  counts: {
    critical: number;
    warning: number;
    shifts_checked: number;
  };
  meta?: {
    /** Department ids whose shifts are in scope but that have no active CA. */
    departments_without_ca?: number[];
  };
  rules: IComplianceRuleResult[];
  anomalies: IComplianceAnomaly[];
}

export interface IComplianceCheckParams {
  start_date: string;
  end_date: string;
  sectionId?: number;
}

export interface IComplianceLastScore {
  score: number;
  critical_count: number;
  warning_count: number;
  shifts_checked: number;
  period_start: string;
  period_end: string;
  checked_at: string;
}

export interface IComplianceDismissalItem {
  code: string;
  entity_type: string;
  entity_id: number;
  ressource_record_id?: number | null;
}

export const anomalyKey = (a: Pick<IComplianceAnomaly, 'code' | 'entity_type' | 'entity_id'>): string =>
  `${a.code}|${a.entity_type ?? ''}|${a.entity_id ?? ''}`;
