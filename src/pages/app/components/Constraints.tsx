import { Constraint } from '@/types/constraint.model';
import { isBlockingConstraint } from '@/utils/shiftConstraints';
import React from 'react';
import { useTranslation } from 'react-i18next';

type Props = {
  message: Constraint[];
  oneMessage?: boolean;
};

type CustomRuleGroup = {
  key: string;
  title: string;
  rows: Constraint[];
};

const isCustomRuleRow = (constraint: Constraint): boolean =>
  constraint.pipe === 'custom' || !!constraint.code?.startsWith('custom');

const groupCustomRuleRows = (rows: Constraint[]): CustomRuleGroup[] => {
  const groups: CustomRuleGroup[] = [];
  rows.forEach((row) => {
    const key = row.details?.ruleId != null ? String(row.details.ruleId) : `title:${row.title}`;
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = { key, title: row.title, rows: [] };
      groups.push(group);
    }
    group.rows.push(row);
  });
  groups.forEach((group) =>
    group.rows.sort((a, b) => (a.details?.clauseIndex ?? 0) - (b.details?.clauseIndex ?? 0)),
  );
  return groups;
};

const Constraints: React.FC<Props> = ({ message, oneMessage }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  if (oneMessage) {
    return <span>{message}</span>;
  }

  const standardRows = message.filter((constraint) => !isCustomRuleRow(constraint));
  const customRuleGroups = groupCustomRuleRows(
    message.filter(
      (constraint) => isCustomRuleRow(constraint) && constraint.code !== 'custom.rules_failed',
    ),
  );

  const clauseMessage = (row: Constraint): string => {
    const metric = row.code?.split('.')[1] ?? '';
    return t(`SCHEDULE.CONSTRAINTS.CUSTOM_RULE_${metric.toUpperCase()}`, {
      ...row.details,
      defaultValue: t('SCHEDULE.CONSTRAINTS.CUSTOM_RULE_GENERIC', row.details) as string,
    });
  };

  return (
    <ul>
      {standardRows.map((constraint, index) => (
        <li key={`constraint_${index}`}>
          {t(`SCHEDULE.CONSTRAINTS.${constraint.title}`, {
            ...constraint.details,
            defaultValue: constraint.message || constraint.title || constraint.code,
          })}
        </li>
      ))}
      {customRuleGroups.map((group) => (
        <li key={`custom_rule_${group.key}`}>
          {t('SCHEDULE.CONSTRAINTS.CUSTOM_RULE', { title: group.title })}
          <ul>
            {group.rows.map((row, index) => (
              <li
                key={`custom_rule_${group.key}_${index}`}
                style={{ color: isBlockingConstraint(row) ? '#cf1322' : '#d46b08' }}
              >
                {clauseMessage(row)}{' '}
                <span style={{ fontWeight: 600 }}>
                  (
                  {t(
                    isBlockingConstraint(row)
                      ? 'SCHEDULE.CONSTRAINTS.CUSTOM_RULE_BLOCKING'
                      : 'SCHEDULE.CONSTRAINTS.CUSTOM_RULE_WARNING',
                  )}
                  )
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
};

export default Constraints;
