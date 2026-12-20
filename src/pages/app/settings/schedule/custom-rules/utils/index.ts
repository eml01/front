import { TFunction } from 'i18next';
import {
  CustomRuleCondition,
  CustomRuleConstraint,
  CustomRuleOption,
  CustomRuleVocabulary,
} from '../types';

type ApiErrorLike = {
  status?: number;
  response?: { message?: string; errors?: Record<string, string[]> };
};

export const getErrorStatus = (error: unknown): number | undefined =>
  (error as ApiErrorLike | null)?.status;

export const isForbiddenError = (error: unknown): boolean => getErrorStatus(error) === 403;

export const getValidationErrors = (error: unknown): Record<string, string[]> | null => {
  const err = error as ApiErrorLike | null;
  if (err?.status === 422 && err.response?.errors) {
    return err.response.errors;
  }
  return null;
};

const CLAUSE_FIELD_PATH = /^clauses\.\d+\.(condition|constraint)\.(subject|operator|metric|value)(\.\d+)?$/;

const isFieldErrorPath = (path: string): boolean =>
  path === 'name' || path === 'active' || path === 'pos' || CLAUSE_FIELD_PATH.test(path);

export const buildFieldErrors = (errors: Record<string, string[]>, t: TFunction) =>
  Object.keys(errors)
    .filter(isFieldErrorPath)
    .map((path) => {
      const translationPath = path.replace(/^clauses\.\d+\./, '').replace(/\.\d+$/, '');
      return {
        name: path.split('.').map((segment) => (/^\d+$/.test(segment) ? Number(segment) : segment)),
        errors: [t(`custom-rules.errors.${translationPath}`, t('custom-rules.errors.generic') as string) as string],
      };
    });

export const getRuleLevelErrors = (errors: Record<string, string[]>): string[] =>
  Object.keys(errors)
    .filter((path) => !isFieldErrorPath(path))
    .flatMap((path) => errors[path]);

export const findConditionSubject = (vocabulary: CustomRuleVocabulary | undefined, key?: string) =>
  vocabulary?.conditionSubjects.find((s) => s.key === key);

export const findConstraintMetric = (vocabulary: CustomRuleVocabulary | undefined, key?: string) =>
  vocabulary?.constraintMetrics.find((m) => m.key === key);

export const translateSubject = (key: string, t: TFunction): string =>
  t(`custom-rules.subjects.${key}`, key) as string;

export const translateMetric = (key: string, t: TFunction): string =>
  t(`custom-rules.metrics.${key}`, key) as string;

export const translateOperator = (operator: string, t: TFunction): string =>
  t(`custom-rules.operators.${operator}`, operator) as string;

export const translateUnit = (unit: string, t: TFunction): string =>
  t(`custom-rules.units.${unit}`, unit) as string;

export const translateScope = (scope: string, t: TFunction): string =>
  t(`custom-rules.scopes.${scope}`, scope) as string;

export const translateSubjectDesc = (key: string, t: TFunction): string =>
  t(`custom-rules.descriptions.subjects.${key}`, '') as string;

export const translateOperatorDesc = (operator: string, t: TFunction): string =>
  t(`custom-rules.descriptions.operators.${operator}`, '') as string;

export const translateMetricDesc = (key: string, t: TFunction): string =>
  t(`custom-rules.descriptions.metrics.${key}`, '') as string;

const WEEKDAY_LABEL_KEYS: Record<string, string> = {
  '1': 'GLOBAL.MONDAY',
  '2': 'GLOBAL.TUESDAY',
  '3': 'GLOBAL.WEDNESDAY',
  '4': 'GLOBAL.THURSDAY',
  '5': 'GLOBAL.FRIDAY',
  '6': 'GLOBAL.SATURDAY',
  '7': 'GLOBAL.SUNDAY',
  holiday: 'GLOBAL.HOLIDAY',
};

export const subjectOptionLabel = (subjectKey: string, value: string, fallback: string, t: TFunction): string => {
  if (subjectKey === 'day_of_week' && WEEKDAY_LABEL_KEYS[value]) {
    return t(WEEKDAY_LABEL_KEYS[value], fallback) as string;
  }
  return fallback;
};

const formatConditionValue = (
  value: string[] | number | number[],
  subjectKey: string,
  options: CustomRuleOption[] | undefined,
  t: TFunction,
): string => {
  if (Array.isArray(value)) {
    if (value.every((v) => typeof v === 'number')) {
      return value.join(' – ');
    }
    return value
      .map((v) => {
        const raw = options?.find((o) => o.value === v)?.label ?? String(v);
        return subjectOptionLabel(subjectKey, String(v), raw, t);
      })
      .join(', ');
  }
  return String(value);
};

export const summarizeCondition = (
  condition: CustomRuleCondition,
  vocabulary: CustomRuleVocabulary | undefined,
  t: TFunction,
): string => {
  const subject = vocabulary?.conditionSubjects.find((s) => s.key === condition.subject);
  const value = formatConditionValue(condition.value, condition.subject, subject?.options, t);
  return `${translateSubject(condition.subject, t)} ${translateOperator(condition.operator, t)} ${value}`.trim();
};

export const summarizeConstraint = (
  constraint: CustomRuleConstraint,
  vocabulary: CustomRuleVocabulary | undefined,
  t: TFunction,
): string => {
  const metric = vocabulary?.constraintMetrics.find((m) => m.key === constraint.metric);
  const metricLabel = translateMetric(constraint.metric, t);
  const operatorLabel = translateOperator(constraint.operator, t);

  if (constraint.value === null || constraint.value === undefined) {
    return `${metricLabel} · ${operatorLabel}`;
  }

  if (Array.isArray(constraint.value) && constraint.value.some((v) => typeof v === 'string')) {
    return `${metricLabel} ${operatorLabel} ${constraint.value.join(' – ')}`;
  }

  const unit = metric?.unit ? ` ${translateUnit(metric.unit, t)}` : '';
  const valueText = Array.isArray(constraint.value) ? constraint.value.join(' – ') : constraint.value;
  return `${metricLabel} ${operatorLabel} ${valueText}${unit}`;
};

export const sortRules = <T extends { pos: number; id: string }>(rules: T[]): T[] =>
  [...rules].sort((a, b) => a.pos - b.pos || a.id.localeCompare(b.id, undefined, { numeric: true }));

export const conditionTargetsOnlyFreeShifts = (
  operator: string | undefined,
  value: unknown,
  subjectOptions: CustomRuleOption[] | undefined,
): boolean => {
  const options = subjectOptions ?? [];
  const freeOption = options.find((o) => o.unassigned);
  if (!freeOption) return false;

  const selected = Array.isArray(value) ? value.map(String) : [];
  if (selected.length === 0) return false;

  if (operator === 'is_one_of') {
    return selected.length === 1 && selected[0] === freeOption.value;
  }
  if (operator === 'is_none_of') {
    const otherValues = options.filter((o) => !o.unassigned).map((o) => o.value);
    return (
      otherValues.length > 0 &&
      otherValues.every((v) => selected.includes(v)) &&
      !selected.includes(freeOption.value)
    );
  }
  return false;
};
