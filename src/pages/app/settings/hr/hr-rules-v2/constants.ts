/**
 * Every condition type the back-end understands. The TS union derives
 * from this list, so we keep all of them — even the ones we hide from
 * the create dropdown — to stay backwards compatible with rules that
 * already use the hidden types in the database.
 */
export const CONDITION_TYPES = [
  'time_range',
  'weekday',
  'holiday',
  'eve_of_holiday',
  'day_after_holiday',
  'night',
  'crosses_midnight',
  'duration_day',
  'duration_week',
  'duration_month',
  'duration_cycle',
  'consecutive_days',
  'consecutive_days_in_window',
  'worked_days_in_period',
  'late_ends_in_week',
  'last_shift_of_week',
  'rest_between_shifts',
  'shift_duration',
  'split_shift_pause',
  'user_category',
  'contract_type',
  'regime',
  'age',
  'is_absence',
  'absence_type',
  'section',
  'date_range',
] as const;

/**
 * Subset of CONDITION_TYPES the rule builder offers when the user picks
 * a NEW condition. Hidden types still load fine for existing rules but
 * no longer show up as a creation option (CX feedback: too noisy).
 */
export const VISIBLE_CONDITION_TYPES = [
  'time_range',
  'weekday',
  'holiday',
  'eve_of_holiday',
  'day_after_holiday',
  'night',
  'crosses_midnight',
  'duration_day',
  'duration_week',
  'duration_month',
  'consecutive_days',
  'worked_days_in_period',
  'late_ends_in_week',
  'last_shift_of_week',
  'shift_duration',
  'user_category',
  'contract_type',
  'regime',
  'age',
  'is_absence',
  'absence_type',
  'section',
  'date_range',
] as const;

export const OPERATORS = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'between'] as const;

/**
 * Operators offered per condition type. Restricting the choices forces
 * customers down the legally-correct path (e.g. "weekday" can only be
 * "is" / "is not", a comparison ">=" makes no sense). Conditions absent
 * from this map fall back to the full OPERATORS list.
 *
 * The "boolean" condition types (holiday / eve / day_after) don't even
 * render an operator selector — the matcher only supports eq, the value
 * is a yes/no checkbox.
 */
export const ALLOWED_OPERATORS_BY_CONDITION_TYPE: Record<string, ReadonlyArray<typeof OPERATORS[number]>> = {
  time_range: ['eq', 'neq', 'between'],
  weekday: ['eq', 'neq', 'in'],
  holiday: ['eq'],
  eve_of_holiday: ['eq'],
  day_after_holiday: ['eq'],
  night: ['eq', 'neq', 'between'],
  duration_day: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
  duration_week: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
  duration_month: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
  duration_cycle: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
  consecutive_days: ['eq', 'gt', 'gte', 'lt', 'lte'],
  worked_days_in_period: ['eq', 'gt', 'gte', 'lt', 'lte'],
  late_ends_in_week: ['eq', 'gt', 'gte', 'lt', 'lte'],
  last_shift_of_week: ['eq'],
  shift_duration: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
  user_category: ['eq', 'neq', 'in'],
  contract_type: ['eq', 'neq', 'in'],
  regime: ['eq', 'neq'],
  age: ['gt', 'gte', 'lt', 'lte'],
  crosses_midnight: ['eq'],
  is_absence: ['eq'],
  absence_type: ['eq', 'neq', 'in'],
  section: ['eq', 'neq', 'in'],
  date_range: ['eq'],
};

/** Condition types that render as a yes/no checkbox (no operator UI). */
export const BOOLEAN_FLAG_CONDITION_TYPES: ReadonlyArray<string> = [
  'holiday',
  'eve_of_holiday',
  'day_after_holiday',
  'crosses_midnight',
  'is_absence',
  'last_shift_of_week',
];

/** Absence kinds offered by the absence_type condition (mirror back-end). */
export const ABSENCE_TYPES = ['sick', 'vacation', 'recup', 'other'] as const;

export const ACTION_TYPES = ['apply_code', 'add_code', 'subtract_code', 'add_allowance', 'stop'] as const;

/** `fixed_hours`: a set number of hours (params_json.hours), whatever the shift's length. */
export const ACTION_SCOPES = ['full_shift', 'exceeding_only', 'condition_window', 'fixed_hours'] as const;

export const RULE_TYPES = ['planned', 'clocking', 'both'] as const;
