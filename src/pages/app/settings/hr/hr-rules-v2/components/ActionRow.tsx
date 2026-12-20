import { ExclamationCircleFilled } from '@ant-design/icons';
import { Button, Input, InputNumber, Select, Tooltip } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ACTION_SCOPES, ACTION_TYPES } from '../constants';
import { useAvailableCodes } from '../hooks/useAvailableCodes';
import { ActionScope, ActionType, IHrRuleV2Action, IHrRuleV2Condition } from '../types';

interface Props {
  className?: string;
  action: IHrRuleV2Action;
  /** Sibling conditions on the same rule. Used to detect when the user
   *  picks `exceeding_only` without any duration_* condition — the V2
   *  evaluator then has no threshold to compare against and falls back
   *  to applying the code on the whole shift, which is the trap the
   *  customer hit on Waer Waters. */
  conditions?: IHrRuleV2Condition[];
  onChange: (next: IHrRuleV2Action) => void;
  onRemove: () => void;
}

const ActionRow: React.FC<Props> = ({ className, action, conditions, onChange, onRemove }) => {
  const { t } = useTranslation();
  const { codes: catalogCodes } = useAvailableCodes();

  const update = (patch: Partial<IHrRuleV2Action>) => onChange({ ...action, ...patch });

  // Make sure the code already chosen on the action is selectable even
  // before /codes resolves (e.g. when opening Edit before fetch returns).
  const codes = [...catalogCodes];
  if (action.hr_timesheet_code) {
    const resolvedId = Number(action.hr_timesheet_code.id);
    if (!codes.find((c) => Number(c.id) === resolvedId)) {
      codes.unshift({
        id: resolvedId,
        code: action.hr_timesheet_code.code,
        name: action.hr_timesheet_code.name,
        shortcode: null,
        hr_partner: null,
        is_custom: false,
        is_special: false,
      });
    }
  }

  // Display/search label: "name - shortcode (code)" like the social
  // secretariat picker (e.g. "Télétravail - Tw (23)"); falls back to
  // "code — name" when the code has no shortcode.
  const codeLabel = (c: { code: string; name: string; shortcode?: string | null }): string =>
    c.shortcode ? `${c.name} - ${c.shortcode} (${c.code})` : `${c.code} — ${c.name}`;

  const isStop = action.action_type === 'stop';
  const isAllowance = action.action_type === 'add_allowance';

  const scope = action.scope ?? 'full_shift';
  const hasDurationCondition = (conditions ?? []).some((c) =>
    c.condition_type === 'shift_duration'
      || c.condition_type === 'duration_day'
      || c.condition_type === 'duration_week'
      || c.condition_type === 'duration_month',
  );
  const showExceedingWarning = scope === 'exceeding_only' && !hasDurationCondition;
  const scopeDescription = scope
    ? t(`HR.RULES_V2.SCOPE_DESC.${scope.toUpperCase()}`, '')
    : '';

  return (
    <div className={className}>
      <div className="row primary">
        <Select<ActionType>
          value={action.action_type}
          onChange={(v) => update({ action_type: v, scope: v === 'add_allowance' ? null : 'full_shift', params_json: v === 'add_allowance' ? { frequency: 'per_day' } : {} })}
          className="type-select"
          optionLabelProp="label"
          dropdownMatchSelectWidth={360}
          getPopupContainer={(el) => el.parentElement || document.body}
        >
          {ACTION_TYPES.map((type) => {
            const label = t(`HR.RULES_V2.ACTION_TYPES.${type.toUpperCase()}`, type);
            const desc = t(`HR.RULES_V2.ACTION_TYPE_DESC.${type.toUpperCase()}`, '');
            return (
              <Select.Option key={type} value={type} label={label}>
                <div className="opt-row">
                  <span className="opt-label">{label}</span>
                  {desc && <span className="opt-desc">{desc}</span>}
                </div>
              </Select.Option>
            );
          })}
        </Select>

        {!isStop && (
          <Select
            value={action.hr_timesheet_code_id ?? undefined}
            onChange={(v) => update({ hr_timesheet_code_id: v ?? null })}
            allowClear
            showSearch
            placeholder={t('GLOBAL.CODE', 'Code')}
            optionFilterProp="label"
            className="code-select"
            getPopupContainer={(el) => el.parentElement || document.body}
          >
            {codes.map((c) => (
              // `label` (plain string) drives the search; the ★ stays in the
              // rendered children only. Without this, special codes (which
              // carry the ★ React node) are not matched when typing.
              <Select.Option key={c.id} value={Number(c.id)} label={codeLabel(c)}>
                {c.is_special ? <span style={{ color: '#fadb14', marginRight: 4 }}>★</span> : null}
                {codeLabel(c)}
              </Select.Option>
            ))}
          </Select>
        )}

        <Tooltip title={t('GLOBAL.REMOVE', 'Remove')}>
          <Button
            type="text"
            danger
            className="remove-btn"
            onClick={onRemove}
            icon={<i className="icon-trash-empty" />}
          />
        </Tooltip>
      </div>

      {isAllowance && (
        <div className="row secondary">
          <Select value={String(action.params_json?.frequency ?? 'per_day')}
            onChange={(frequency) => update({ params_json: { frequency } })} className="scope-select">
            {['per_day', 'per_shift'].map((frequency) => (
              <Select.Option key={frequency} value={frequency}>
                {t(`HR.RULES_V2.ALLOWANCE.${frequency.toUpperCase()}`)}
              </Select.Option>
            ))}
          </Select>
        </div>
      )}
      {!isStop && !isAllowance && (
        <div className="row secondary">
          <Select<ActionScope>
            value={action.scope ?? undefined}
            onChange={(v) => update({ scope: v ?? null })}
            allowClear
            placeholder={t('HR.RULES_V2.SCOPES.FULL_SHIFT', 'scope')}
            className="scope-select"
            optionLabelProp="label"
            dropdownMatchSelectWidth={520}
            getPopupContainer={(el) => el.parentElement || document.body}
          >
            {ACTION_SCOPES.map((s) => {
              const label = t(`HR.RULES_V2.SCOPES.${s.toUpperCase()}`, s);
              const desc = t(`HR.RULES_V2.SCOPE_DESC.${s.toUpperCase()}`, '');
              return (
                <Select.Option key={s} value={s} label={label}>
                  <div className="opt-row">
                    <span className="opt-label">{label}</span>
                    {desc && <span className="opt-desc">{desc}</span>}
                  </div>
                </Select.Option>
              );
            })}
          </Select>

          {/* The override code only makes sense for "exceeding_only"
              scope (overtime breakout code). Hide it for the other
              scopes so the form stays uncluttered. */}
          {/* a set number of hours, whatever the shift's length (0 < h <= 24) */}
          {scope === 'fixed_hours' && (
            <InputNumber
              value={(action.params_json?.hours as number | undefined) ?? undefined}
              onChange={(hours) =>
                update({ params_json: { ...(action.params_json ?? {}), hours: hours ?? undefined } })
              }
              min={0.25}
              max={24}
              step={0.5}
              placeholder={t('HR.RULES_V2.FIXED_HOURS', 'Heures')}
              addonAfter="h"
              className="params-input"
            />
          )}
          {scope === 'exceeding_only' && (
            <Input
              value={(action.params_json?.code as string) ?? ''}
              onChange={(e) =>
                update({ params_json: { ...(action.params_json ?? {}), code: e.target.value } })
              }
              placeholder={t('HR.RULES_V2.CODE_OVERRIDE_HINT', 'override code (optional)')}
              className="params-input"
            />
          )}
        </div>
      )}

      {!isStop && (
        <div className="scope-help">{t(`HR.RULES_V2.ACTION_TYPE_DESC.${action.action_type.toUpperCase()}`, '')}</div>
      )}

      {!isStop && !isAllowance && scopeDescription && (
        <div className="scope-help">{scopeDescription}</div>
      )}

      {!isStop && !isAllowance && showExceedingWarning && (
        <div className="scope-warn">
          <ExclamationCircleFilled />
          <span>
            {t(
              'HR.RULES_V2.SCOPE_WARN_NO_DURATION',
              '"Overtime hours" needs a duration condition (day/week/month) to define the threshold. Without one, the rule may apply to the whole shift.',
            )}
          </span>
        </div>
      )}
    </div>
  );
};

export default styled(ActionRow)`
  background: #f7faff;
  border: 1px solid #e3ecf8;
  border-radius: 8px;
  padding: 12px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    border-color: #c7d8ee;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .row.secondary {
    margin-top: 8px;
  }

  .type-select {
    min-width: 180px;
    flex: 0 0 auto;
  }

  .code-select {
    min-width: 320px;
    flex: 1;
  }

  .scope-select {
    min-width: 320px;
    flex: 0 1 auto;
  }

  .params-input {
    min-width: 220px;
    flex: 1;
  }

  .remove-btn {
    margin-left: auto;
  }

  .scope-help {
    margin-top: 8px;
    font-size: 12px;
    color: #5a6477;
    line-height: 1.45;
  }

  .scope-warn {
    margin-top: 8px;
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 8px 10px;
    border-radius: 6px;
    background: #fffbe6;
    border: 1px solid #ffe58f;
    color: #874d00;
    font-size: 12px;
    line-height: 1.45;
  }

  .scope-warn .anticon {
    color: #faad14;
    margin-top: 2px;
    flex-shrink: 0;
  }

  /* Inline option layout for the action_type + scope dropdowns,
     mirroring the condition row pattern: short label on top + grey
     description on the second line. AntD portals the popup into the
     parentElement we hand it via getPopupContainer, so these
     selectors apply via the option's content wrapper. */
  .opt-row {
    display: flex;
    flex-direction: column;
    gap: 1px;
    line-height: 1.3;
  }

  .opt-row .opt-label {
    font-weight: 500;
    color: #1f2937;
  }

  .opt-row .opt-desc {
    font-size: 12px;
    color: #6b7280;
    white-space: normal;
  }
`;
