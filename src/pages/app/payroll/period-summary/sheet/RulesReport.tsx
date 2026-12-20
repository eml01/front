import { faCircle, faCircleCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { TFunction } from 'i18next';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { actionTypeLabel, conditionTypeLabel } from '@/pages/app/settings/hr/hr-rules-v2/helpers';

/** Une regle de paie de l'etablissement et ce qu'elle a fait sur la fiche (RULES_REPORT, moteur V2). */
export interface SheetRuleReport {
  id: string | number;
  name?: string | null;
  applied: boolean;
  days: number;
  reason?: string | null;
  actions?: { action_type: string; hr_timesheet_code?: { code: string; name?: string | null } | null }[] | null;
}

const REASONS: Record<string, string> = {
  stopped: 'payroll.sheet.rules.reason-stopped',
  manager_code: 'payroll.sheet.rules.reason-manager-code',
  nothing_to_apply: 'payroll.sheet.rules.reason-nothing-to-apply',
  no_shift: 'payroll.sheet.rules.reason-no-shift',
};

/** Son nom, ou ce que font ses actions quand la migration l'a nomme « ... -> ... ». */
const ruleTitle = (rule: SheetRuleReport, t: TFunction): string => {
  const name = (rule.name ?? '').trim();
  if (name && !name.includes(' -> ') && name.length <= 60) return name;
  const actions = (rule.actions ?? []).map((action) => {
    const code = action.hr_timesheet_code;
    const label = code ? `${code.code}${code.name ? ` ${code.name}` : ''}` : '';
    return `${actionTypeLabel(action.action_type as any, t)} ${label}`.trim();
  });
  return actions.length > 0 ? actions.join(' · ') : name || t('HR.RULES_V2.UNNAMED', 'Unnamed rule');
};

const Card = styled.div`
  background: #fff;
  border: 1px solid var(--shy-grey-150);
  border-radius: 12px;
  padding: 16px 20px 18px;

  .head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;
  }
  .title {
    flex: 1;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--fg-3);
  }
  .summary {
    font-size: 11px;
    color: var(--shy-grey-400, #667085);
    font-variant-numeric: tabular-nums;
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }
  .icon {
    margin-top: 3px;
    width: 12px;
    font-size: 12px;
    flex: none;
  }
  .name {
    margin: 0;
    font-size: 12.5px;
    font-weight: 500;
    color: var(--fg-1);
  }
  .detail {
    margin: 0;
    font-size: 11px;
    color: var(--shy-grey-400, #667085);
  }
`;

/**
 * Sous la grille, en petit : chaque regle de paie de l'etablissement et ce
 * qu'elle a fait sur cette fiche, comme le moteur le rapporte — les jours ou
 * elle a ecrit, ou pourquoi elle ne l'a jamais fait. Dans l'ordre des regles,
 * puisqu'une regle placee avant peut arreter les suivantes. Rien quand le
 * moteur V1 a repondu (pas de rapport).
 */
const RulesReport: React.FC<{ rules?: SheetRuleReport[] | null; base: 'planned' | 'clocking' }> = ({ rules, base }) => {
  const { t } = useTranslation();
  if (!rules || rules.length === 0) return null;

  const reason = (rule: SheetRuleReport): string => {
    const why = rule.reason ?? '';
    if (why.startsWith('condition:')) {
      return t('payroll.sheet.rules.reason-condition', {
        condition: conditionTypeLabel(why.slice('condition:'.length) as any, t),
      });
    }
    if (why.startsWith('code_not_sent:')) {
      return t('payroll.sheet.rules.reason-code-not-sent', { code: why.slice('code_not_sent:'.length) });
    }
    if (why === 'base') {
      return base === 'planned'
        ? t('payroll.sheet.rules.reason-base-planned')
        : t('payroll.sheet.rules.reason-base-clocking');
    }
    return t(REASONS[why] ?? 'payroll.sheet.rules.reason-unknown');
  };

  return (
    <Card>
      <div className="head">
        <span className="title">{t('payroll.sheet.rules.title')}</span>
        <span className="summary">
          {t('payroll.sheet.rules.summary', {
            applied: rules.filter((rule) => rule.applied).length,
            total: rules.length,
          })}
        </span>
      </div>
      <ul>
        {rules.map((rule) => (
          <li key={String(rule.id)}>
            <FontAwesomeIcon
              icon={rule.applied ? faCircleCheck : faCircle}
              className="icon"
              style={{ color: rule.applied ? '#17B26A' : 'var(--shy-grey-300, #98a2b3)' }}
            />
            <div>
              <p className="name">{ruleTitle(rule, t)}</p>
              <p className="detail">
                {rule.applied
                  ? t(rule.days === 1 ? 'payroll.sheet.rules.applied-one' : 'payroll.sheet.rules.applied-many', {
                      count: rule.days,
                    })
                  : reason(rule)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
};

export default RulesReport;
