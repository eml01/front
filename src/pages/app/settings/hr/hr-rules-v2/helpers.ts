import { TFunction } from 'i18next';
import { ActionType, ConditionType, IHrRuleV2Action, IHrRuleV2Condition, RuleType } from './types';

const WEEKDAY_LABEL_KEYS: Record<number, string> = {
  0: 'GLOBAL.SUNDAY',
  1: 'GLOBAL.MONDAY',
  2: 'GLOBAL.TUESDAY',
  3: 'GLOBAL.WEDNESDAY',
  4: 'GLOBAL.THURSDAY',
  5: 'GLOBAL.FRIDAY',
  6: 'GLOBAL.SATURDAY',
};

const WEEKDAY_FALLBACK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type TagPalette = 'blue' | 'cyan' | 'geekblue' | 'green' | 'gold' | 'orange' | 'red' | 'purple' | 'magenta' | 'default';

const CONDITION_GROUP_COLOR: Record<string, TagPalette> = {
  time_range: 'purple',
  night: 'purple',
  weekday: 'cyan',
  holiday: 'magenta',
  eve_of_holiday: 'magenta',
  day_after_holiday: 'magenta',
  duration_day: 'orange',
  duration_week: 'orange',
  duration_month: 'orange',
  duration_cycle: 'orange',
  consecutive_days: 'gold',
  consecutive_days_in_window: 'gold',
  worked_days_in_period: 'gold',
  late_ends_in_week: 'purple',
  last_shift_of_week: 'gold',
  rest_between_shifts: 'gold',
  shift_duration: 'orange',
  split_shift_pause: 'gold',
  user_category: 'geekblue',
  contract_type: 'geekblue',
  regime: 'geekblue',
  age: 'geekblue',
};

const ACTION_TYPE_COLOR: Record<ActionType, TagPalette> = {
  apply_code: 'blue',
  add_code: 'green',
  add_allowance: 'gold',
  subtract_code: 'red',
  stop: 'default',
};

const RULE_TYPE_COLOR: Record<RuleType, TagPalette> = {
  planned: 'blue',
  clocking: 'cyan',
  both: 'purple',
};

export const conditionTagColor = (type: ConditionType | string): TagPalette =>
  CONDITION_GROUP_COLOR[type] ?? 'default';

export const actionTagColor = (type: ActionType): TagPalette => ACTION_TYPE_COLOR[type] ?? 'default';

export const ruleTypeTagColor = (type: RuleType): TagPalette => RULE_TYPE_COLOR[type] ?? 'default';

const OPERATOR_SYMBOL: Record<string, string> = {
  eq: '=',
  neq: '≠',
  gt: '>',
  gte: '≥',
  lt: '<',
  lte: '≤',
  in: '∈',
  between: '↔',
};

export const operatorLabel = (op: string): string => OPERATOR_SYMBOL[op] ?? op;

export const operatorTooltipKey = (op: string): string => `HR.RULES_V2.OPERATORS.${op.toUpperCase()}`;

interface UserCategory {
  id: string | number;
  name: string;
}

interface CodeOption {
  id: string | number;
  code: string;
  name: string;
}

interface SectionOption {
  id?: string | number;
  name?: string;
  section_name?: string;
}

export const summarizeCondition = (
  c: IHrRuleV2Condition,
  t: TFunction,
  userCategories: UserCategory[] = [],
  sections: SectionOption[] = [],
): string => {
  const v = c.value_json ?? {};
  const op = operatorLabel(c.operator);

  switch (c.condition_type) {
    case 'time_range':
    case 'night':
      return `${v.start ?? '?'} → ${v.end ?? '?'}`;
    case 'weekday': {
      const days = (v.days as number[]) ?? [];
      if (days.length === 7) return t('GLOBAL.EVERYDAY', '7/7');
      return days
        .slice()
        .sort((a, b) => a - b)
        .map((d) => t(WEEKDAY_LABEL_KEYS[d] ?? '', WEEKDAY_FALLBACK[d] ?? String(d)))
        .join(', ');
    }
    case 'holiday':
    case 'eve_of_holiday':
    case 'day_after_holiday':
      return v.value === false ? t('GLOBAL.NO', 'No') : t('GLOBAL.YES', 'Yes');
    case 'duration_day':
    case 'duration_week':
    case 'duration_month':
    case 'duration_cycle':
    case 'shift_duration':
    case 'rest_between_shifts':
    case 'split_shift_pause':
      if (v.use_contract) {
        const contractLabel =
          c.condition_type === 'duration_week'
            ? t('HR.RULES_V2.THRESHOLD.CONTRACT_WEEK_SHORT', 'h. contract./sem.')
            : t('HR.RULES_V2.THRESHOLD.CONTRACT_DAY_SHORT', 'h. contract./jour');
        const offset = Number(v.offset ?? 0);
        const offsetLabel = offset ? ` ${offset > 0 ? '+' : ''}${offset}h` : '';
        return `${op} ${contractLabel}${offsetLabel}`;
      }
      return `${op} ${v.hours ?? '?'}h`;
    case 'consecutive_days':
      return `${op} ${v.days ?? '?'} ${t('GLOBAL.DAYS', 'days')}`;
    case 'consecutive_days_in_window':
      return `${op} ${v.days ?? '?'} / ${v.window_days ?? '?'} ${t('GLOBAL.DAYS', 'days')}`;
    case 'worked_days_in_period': {
      const period = (v.period as string) ?? 'week';
      const periodLabel = t(`HR.RULES_V2.PERIOD.${period.toUpperCase()}`, period);
      if (period === 'week' && v.use_contract) {
        const offset = Number(v.offset ?? 0);
        const off = offset ? ` ${offset > 0 ? '+' : ''}${offset}` : '';
        return `${op} ${t('HR.RULES_V2.THRESHOLD.CONTRACT_DAYS_WEEK_SHORT', 'j. contract./sem.')}${off} (${periodLabel})`;
      }
      return `${op} ${v.days ?? '?'} (${periodLabel})`;
    }
    case 'late_ends_in_week':
      return `${t('HR.RULES_V2.LATE_ENDS_AFTER', 'Finit après')} ${v.time ?? '?'} ${op} ${v.count ?? '?'} ${t('HR.RULES_V2.UNITS.COUNT', 'fois')}`;
    case 'age':
      return `${op} ${v.years ?? '?'} ${t('GLOBAL.YEARS', 'years')}`;
    case 'regime':
      return String(v.regime ?? '?');
    case 'contract_type': {
      const types = (v.types as string[]) ?? [];
      return types.length > 0 ? types.join(', ') : '?';
    }
    case 'user_category': {
      // Prefer pre-resolved category_labels (from AI normalisation),
      // fall back to userCategories lookup, then to raw IDs.
      const preResolved = (v.category_labels as string[]) ?? null;
      if (preResolved && preResolved.length > 0) return preResolved.join(', ');
      const ids = (v.category_ids as (string | number)[]) ?? [];
      if (ids.length === 0) return '?';
      const names = ids
        .map((id) => userCategories.find((c) => String(c.id) === String(id))?.name ?? String(id))
        .filter(Boolean);
      return names.join(', ');
    }
    case 'crosses_midnight':
    case 'is_absence':
    case 'last_shift_of_week':
      return v.value === false ? t('GLOBAL.NO', 'No') : t('GLOBAL.YES', 'Yes');
    case 'absence_type': {
      const types = (v.types as string[]) ?? [];
      if (types.length === 0) return '?';
      const label = types.map((a) => t(`HR.RULES_V2.ABSENCE_TYPES.${a.toUpperCase()}`, a)).join(', ');
      return c.operator === 'neq' ? `≠ ${label}` : label;
    }
    case 'section': {
      const ids = (v.section_ids as (string | number)[]) ?? [];
      if (ids.length === 0) return '?';
      const names = ids.map((id) => {
        const found = sections.find((s) => String(s.id) === String(id));
        return found?.name ?? found?.section_name ?? String(id);
      });
      const label = names.join(', ');
      return c.operator === 'neq' ? `≠ ${label}` : label;
    }
    case 'date_range': {
      const start = (v.start as string) ?? '?';
      const end = (v.end as string) ?? null;
      return end && end !== start ? `${start} → ${end}` : String(start);
    }
    default:
      return '';
  }
};

export const summarizeAction = (
  a: IHrRuleV2Action,
  t: TFunction,
  codes: CodeOption[] = [],
): string => {
  if (a.action_type === 'stop') {
    return t('HR.RULES_V2.ACTION_TYPES.STOP', 'Stop');
  }
  // Prefer the server-resolved code, fall back to hrPartners lookup, then params_json.code.
  const resolved = a.hr_timesheet_code ?? null;
  const fallback =
    a.hr_timesheet_code_id !== null && a.hr_timesheet_code_id !== undefined
      ? codes.find((c) => Number(c.id) === Number(a.hr_timesheet_code_id))
      : undefined;

  let codeLabel: string;
  if (resolved) {
    codeLabel = resolved.name && resolved.name !== resolved.code ? `${resolved.code} — ${resolved.name}` : resolved.code;
  } else if (fallback) {
    codeLabel = fallback.name && fallback.name !== fallback.code ? `${fallback.code} — ${fallback.name}` : fallback.code;
  } else {
    codeLabel = (a.params_json?.code as string | undefined) ?? '—';
  }

  const verbKey = `HR.RULES_V2.ACTION_TYPES.${a.action_type.toUpperCase()}`;
  const verb = t(verbKey, a.action_type);
  const frequency = a.action_type === 'add_allowance'
    ? ` — ${t(`HR.RULES_V2.ALLOWANCE.${String(a.params_json?.frequency ?? 'per_day').toUpperCase()}`)}` : '';
  return `${verb}: ${codeLabel}${frequency}`;
};

export const conditionTypeLabel = (type: ConditionType, t: TFunction): string =>
  t(`HR.RULES_V2.CONDITION_TYPES.${type.toUpperCase()}`, type);

export const actionTypeLabel = (type: ActionType, t: TFunction): string =>
  t(`HR.RULES_V2.ACTION_TYPES.${type.toUpperCase()}`, type);

export const ruleTypeLabel = (type: RuleType, t: TFunction): string =>
  t(`HR.RULES_V2.RULE_TYPES.${type.toUpperCase()}`, type);

export const scopeLabel = (scope: string | null | undefined, t: TFunction): string => {
  if (!scope) return '';
  return t(`HR.RULES_V2.SCOPES.${scope.toUpperCase()}`, scope);
};
