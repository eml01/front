// === Enums / Unions ===
export type AnnualizationCalculationBase = 'planned' | 'clockin';
export type AnnualizationStatus = 'ACTIVE' | 'CLOSED' | 'DRAFT';
export type AnnualizationAssignmentStatus = 'ACTIVE' | 'EXITED';
export type ClosureDecision = 'pay_overtime' | 'carry_forward' | 'reset' | 'partial_pay';
export type ClosureStatus = 'pending' | 'validated' | 'exported';
export type ClosurePolicy = 'pay' | 'carry' | 'reset';
export type ClosureType = 'departure' | 'contract_change' | 'manual';
export type AlertSeverity = 'critical' | 'warning' | 'info';
export type AlertType =
  | '48h_exceeded'
  | '44h_avg_12w'
  | 'high_threshold'
  | 'annual_quota_exceeded'
  | 'daily_rest_11h'
  | '11h_rest'
  | 'negative_balance';

// === Config ===
export interface IAnnualizationConfig {
  id: string;
  departmentId: string;
  name: string;
  calculationBase: AnnualizationCalculationBase;
  referenceHours: number; // default 1607
  weeklyLow: number; // default 35
  weeklyHigh: number; // default 42 (seuil HS)
  weeklyMax48?: boolean;
  avgMax44Over12w?: boolean;
  dailyRest11h?: boolean;
  hs25Rate?: number;
  hs50Rate?: number;
  hs25Threshold?: number;
  closurePolicy?: ClosurePolicy;
  periodStart: string; // ISO date
  periodEnd: string; // ISO date
  status: AnnualizationStatus;
  assignmentsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

// === Assignment ===
export interface IAnnualizationAssignmentEmployee {
  firstName: string;
  lastName: string;
  recordId: string;
}

export interface IAnnualizationAssignmentLatestDelta {
  week: string;
  cumulativeDelta: number;
}

export interface IAnnualizationAssignment {
  id: string;
  configId: string;
  employee: IAnnualizationAssignmentEmployee;
  contractWeeklyHours: number;
  effectiveFrom: string;
  effectiveTo?: string;
  status: AnnualizationAssignmentStatus;
  latestDelta?: IAnnualizationAssignmentLatestDelta;
  initialBalanceHours?: number;
  initialBalanceReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

// === Weekly Counter ===
export interface IAnnualizationWeeklyEntry {
  id: string;
  assignmentId: string;
  isoWeek: string | number; // e.g. "2025-W12" or 12
  year: number;
  weekStart: string;
  weekEnd: string;
  hoursPlanned: number;
  hoursClocked: number;
  hoursAssimilated: number;
  hoursUsed: number; // based on calculation_base
  contractBase: number;
  weeklyDelta: number; // hoursUsed - contractBase
  cumulativeDelta: number;
  flushedOvertime: number;
}

// === Counter Summary ===
export interface IAnnualizationCounterSummary {
  assignmentId: string;
  configId?: string;
  recordId?: string;
  contractWeeklyHours?: number;
  weeksCalculated?: number;
  prorataQuota?: number;
  totalWorked?: number;
  totalAssimilated?: number;
  totalFlushed?: number;
  cumulativeDelta?: number;
  projectedBalance?: number;
  periodStart?: string;
  periodEnd?: string;
}

// === Dashboard Summary (computed client-side) ===
export interface IAnnualizationDashboardSummary {
  totalEmployees: number;
  averageGap: number;
  employeesInOvertime: number;
  employeesInDeficit: number;
}

// === Alert ===
export interface IAnnualizationAlert {
  id: string;
  assignmentId: string;
  alertType: AlertType;
  severity: AlertSeverity;
  employee: IAnnualizationAssignmentEmployee;
  message: string;
  week?: string;
  value?: number;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  createdAt: string;
}

// === Closure ===
export interface IAnnualizationClosureLog {
  action: string;
  performedBy?: string;
  performedAt?: string;
  details?: string;
}

export interface IAnnualizationClosureRow {
  id: string;
  assignmentId: string;
  employee: IAnnualizationAssignmentEmployee;
  closureType?: ClosureType;
  periodStart?: string;
  periodEnd?: string;
  prorataQuota: number;
  totalWorked: number;
  totalAssimilated?: number;
  totalEffectiveHours?: number;
  flushTotal?: number;
  weeklyFlushHours?: number;
  remainingBalance?: number;
  initialBalanceHours?: number;
  finalBalance: number;
  hs25Hours?: number;
  hs50Hours?: number;
  hs25Rate?: number;
  hs50Rate?: number;
  overtimeAmount?: number;
  regularizationAmount?: number;
  carryForwardHours?: number;
  partialHours?: number;
  decision: ClosureDecision | 'pending';
  status: ClosureStatus;
  decidedBy?: string;
  decidedAt?: string;
  validatedBy?: string;
  validatedAt?: string;
  exportedAt?: string;
  notes?: string;
  logs?: IAnnualizationClosureLog[];
  createdAt?: string;
}
