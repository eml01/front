export interface IBalanceSheet {
  year: number;
  month: number;
  planned: number;
  shifts_count: number;
  planned_norm: number;
  clocking: number;
  clocking_count: number;
  clocking_norm: number;
  contract: string;
  counter: number;
  balance: number;
  modified: number | null;
  comment: string | null;
  weeklyHours?: number | null;
  modified_norm?: number | null;
  modified_balance?: number | null;
  norm?: number | null;
}
