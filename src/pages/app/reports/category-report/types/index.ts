export type CategoryReportSource = 'PLANNED' | 'CLOCKED' | 'PROFILE';

export type CategoryReportRecalculationStatus = 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';

export interface ICategoryReportTotals {
  headcount: number;
  workedDays: number;
  absenceDays: number;
  totalMinutes: number;
  contractedMinutes: number;
  deltaMinutes: number;
}

export interface ICategoryReportRow {
  recordId: string;
  calculationSource?: 'PLANNED' | 'CLOCKED';
  displayName: string;
  workedDays: number;
  absenceDays: number;
  contractDaysWeek: number | null;
  contractHoursWeek: number | null;
  totalMinutes: number;
  contractedMinutes: number;
  deltaMinutes: number;
  workingTimeRegime: 'FULL' | 'PART' | 'FLEX' | null;
  withoutWork: boolean;
}

export interface ICategoryReportGroup {
  id: string | null;
  name: string;
  totals: ICategoryReportTotals;
  rows: ICategoryReportRow[];
}

export interface ICategoryReport {
  source: CategoryReportSource;
  start: number;
  end: number;
  countersCalculatedAt: string | null;
  withoutWorkCount: number;
  totals: ICategoryReportTotals;
  groups: ICategoryReportGroup[];
}

export interface ICategoryReportRecalculation {
  batchId: string;
  status: CategoryReportRecalculationStatus;
  total: number;
  done: number;
  failed: number;
  progress: number;
}

export interface CategoryReportParams {
  start: number;
  end: number;
  source: CategoryReportSource;
  includeWithoutWork?: boolean;
  sectionId?: string | null;
  userCategoryId?: string | null;
  userRecordId?: string | null;
}

/**
 * Periods the report can be asked for: one whole week or one whole month.
 *
 * It confronts worked time with a contract, so a partial period would produce
 * a delta that reads as a shortfall without being one. Contracted hours follow
 * the selection, being summed day by day over whatever is asked for.
 */
export type CategoryReportGranularity = 'week' | 'month';
