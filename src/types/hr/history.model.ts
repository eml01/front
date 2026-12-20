/** Where the Entrées / Sorties block is kept, and where archiving a salarié records their departure. */
export const ENTRIES_EXITS_COUNTRIES = ['FR', 'CH'];

/**
 * Why a salarié left. The v3 API records the code and prints it in the RUP, the v4 API writes it
 * in the payroll file; each keeps its own labels, so the three lists move together.
 */
export const EXIT_REASONS = [
  'trial_period_employer',
  'trial_period_employee',
  'dismissal_personal',
  'dismissal_misconduct',
  'dismissal_economic',
  'resignation',
  'job_abandonment',
  'mutual_agreement',
  'fixed_term_end',
  'apprenticeship_end',
  'retirement',
  'death',
  'transfer',
  'other',
] as const;

export type ExitReason = typeof EXIT_REASONS[number];

export interface IHrHistory {
  id: string;
  name: string | null;
  ressource_record_id: string;
  start: string;
  end: string | null;
  user_category_id: string | null;
  salary: number | null;
  salary_period: string | null;
  day_hours: number | null;
  week_hours: number | null;
  week_days: number | null;
  year_dayoffs: number | null;
  worktime_plan: string | null;
  /** Why the period ended, one of EXIT_REASONS, and what the employer added in their own words. */
  exit_reason?: ExitReason | null;
  exit_note?: string | null;
  created_at: string | null;
  updated_at: string | null;
  deleted_at: string | null;
}
