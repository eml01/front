import { Modal, notification } from 'antd';
import type { TFunction } from 'i18next';
import React from 'react';
import type { Constraint, ConstraintGroups, ResolvedUnit } from '@/types/constraint.model';

const emptyGroups = (): ConstraintGroups => ({ errors: [], warnings: [] });

export const isBlockingConstraint = (constraint: Constraint): boolean => constraint.hardFail !== false;

export const hasBlockingConstraint = (rows?: Constraint[] | null): boolean => !!rows?.some(isBlockingConstraint);

export const splitConstraintRows = (list: Constraint[]): ConstraintGroups => ({
  errors: list.filter(isBlockingConstraint),
  warnings: list.filter((constraint) => !isBlockingConstraint(constraint)),
});

const flattenConstraintBag = (bag: any): Constraint[] => {
  if (!bag || typeof bag !== 'object' || Array.isArray(bag)) return [];
  return Object.values(bag).flat() as Constraint[];
};

export const extractValidationErrorsFromResponseData = (data: any): ConstraintGroups => {
  if (!data) return emptyGroups();

  const rows = [...flattenConstraintBag(data.errors), ...flattenConstraintBag(data.warnings)];
  if (rows.length) return splitConstraintRows(rows);

  if (Array.isArray(data.message)) {
    return splitConstraintRows(data.message as Constraint[]);
  }

  return emptyGroups();
};

export const extractValidationErrorsFromBatchEntry = (entry: any): ConstraintGroups => {
  if (!entry) return emptyGroups();

  const rows = [
    ...(Array.isArray(entry.errors) ? (entry.errors as Constraint[]) : []),
    ...(Array.isArray(entry.warnings) ? (entry.warnings as Constraint[]) : []),
  ];
  if (rows.length) return splitConstraintRows(rows);

  if (Array.isArray(entry.message)) {
    return splitConstraintRows(entry.message as Constraint[]);
  }

  return emptyGroups();
};

const collectRowsAndEnvelopes = (value: any, into: Constraint[]): void => {
  if (!Array.isArray(value)) return;
  value.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    if (Array.isArray(item.warnings)) {
      into.push(...item.warnings);
    } else if (item.title || item.code || item.type) {
      into.push(item);
    }
  });
};

export const extractWarningsFromSuccessResponse = (data: any): Constraint[] => {
  if (!data || typeof data !== 'object') return [];
  const rows: Constraint[] = [];

  if (Array.isArray(data.warnings)) {
    collectRowsAndEnvelopes(data.warnings, rows);
  } else {
    Object.values(data.warnings && typeof data.warnings === 'object' ? data.warnings : {}).forEach((value) =>
      collectRowsAndEnvelopes(value, rows),
    );
  }

  const message = data.message;
  if (message && typeof message === 'object' && !Array.isArray(message)) {
    collectRowsAndEnvelopes(message.warnings, rows);
    collectRowsAndEnvelopes(message.warning, rows);
  }

  if (data.occurrenceWarnings && typeof data.occurrenceWarnings === 'object' && !Array.isArray(data.occurrenceWarnings)) {
    Object.values(data.occurrenceWarnings).forEach((value) => collectRowsAndEnvelopes(value, rows));
  }

  return rows;
};

export const allConstraints = ({ errors, warnings }: ConstraintGroups): Constraint[] => [...errors, ...warnings];

export const isForceableConstraints = ({ errors, warnings }: ConstraintGroups): boolean =>
  errors.length === 0 && warnings.length > 0;

const NO_UNIT: ResolvedUnit = { unit: '', unitShort: '' };

// Resolves the localized long + short unit for a constraint row from its
// backend-supplied `details.format`. `count`/`datetime`/missing carry no unit.
export const resolveConstraintUnit = (format: string | null | undefined, t: TFunction): ResolvedUnit => {
  switch (format) {
    case 'hours':
      return { unit: t('SCHEDULE.CONSTRAINTS.UNITS.HOURS'), unitShort: t('SCHEDULE.CONSTRAINTS.UNITS.HOURS_SHORT') };
    case 'minutes':
      return {
        unit: t('SCHEDULE.CONSTRAINTS.UNITS.MINUTES'),
        unitShort: t('SCHEDULE.CONSTRAINTS.UNITS.MINUTES_SHORT'),
      };
    case 'days':
      return { unit: t('SCHEDULE.CONSTRAINTS.UNITS.DAYS'), unitShort: t('SCHEDULE.CONSTRAINTS.UNITS.DAYS_SHORT') };
    default:
      return NO_UNIT;
  }
};

const isCustomRuleConstraint = (constraint: Constraint): boolean =>
  constraint.pipe === 'custom' || !!constraint.code?.startsWith('custom');

// Builds the human-readable message for a single validation constraint.
// The unit is driven by `details.format`, never hardcoded per constraint code.
export const buildConstraintMessage = (constraint: Constraint, t: TFunction): string => {
  if (isCustomRuleConstraint(constraint)) {
    return t('SCHEDULE.CONSTRAINTS.CUSTOM_RULE', { title: constraint.title });
  }

  const details = constraint.details ?? {};
  const { unit, unitShort } = resolveConstraintUnit(details.format, t);

  // a rule the catalog does not know (DIMONA_MAX_HOURS_DAY…) reads the API's own sentence
  return t(`SCHEDULE.CONSTRAINTS.${constraint.title}`, {
    ...details,
    unit,
    unitShort,
    defaultValue: constraint.message || constraint.title || constraint.code,
  });
};

export const notifyConstraintWarnings = (t: TFunction, rows: Constraint[]): void => {
  if (!rows.length) return;
  const messages = [...new Set(rows.map((row) => buildConstraintMessage(row, t)))];
  notification.warning({
    message: t('SCHEDULE.CONSTRAINTS.WARNINGS_TITLE'),
    description: React.createElement(
      'ul',
      { style: { paddingLeft: 18, marginBottom: 0 } },
      messages.map((text, index) => React.createElement('li', { key: index }, text)),
    ),
    duration: 8,
  });
};

export const monthResultEntryMessage = (entry: any, t: TFunction): string => {
  const title = entry?.type ?? entry?.code ?? '';
  const label = t(`SCHEDULE.CONSTRAINTS.${title}`, { defaultValue: title });
  return entry?.detail != null && entry?.detail !== '' ? `${entry.detail} : ${label}` : label;
};

export const confirmForceCreation = (
  t: TFunction,
  count: number,
  {
    onConfirm,
    onCancel,
  }: {
    onConfirm: () => void;
    onCancel?: () => void;
  },
): void => {
  Modal.confirm({
    className: 'modal-constraints',
    title: t('SCHEDULE.CONSTRAINTS.FORCE_CONFIRM_TITLE'),
    icon: null,
    content: t('SCHEDULE.CONSTRAINTS.FORCE_CONFIRM_CONTENT', { count }),
    cancelText: t('GLOBAL.CANCEL'),
    okText: t('SCHEDULE.CONSTRAINTS.ACKNOWLEDGE_WARNINGS'),
    okButtonProps: { danger: true },
    onOk: onConfirm,
    onCancel,
  });
};

// Wraps a force resubmit as a Modal `onOk` handler that first asks for confirmation.
export const withForceConfirmation =
  (t: TFunction, count: number, forceFn: () => void) =>
  (): void =>
    confirmForceCreation(t, count, { onConfirm: forceFn });
