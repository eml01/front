import { useAvailableCodes } from '../hooks/useAvailableCodes';
import { useAppState } from '@/hooks/use-app-state';
import { AutoComplete, Button, Checkbox, DatePicker, InputNumber, Select, Tooltip } from 'antd';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import {
  ABSENCE_TYPES,
  ALLOWED_OPERATORS_BY_CONDITION_TYPE,
  BOOLEAN_FLAG_CONDITION_TYPES,
  OPERATORS,
  VISIBLE_CONDITION_TYPES,
} from '../constants';
import { operatorLabel, operatorTooltipKey } from '../helpers';
import { ConditionType, IHrRuleV2Condition, Operator } from '../types';
import { hasFeature } from '@/utils';
import { FeatureSlug } from '@/types/feature-slugs.generated';

/**
 * 96 quarter-hour slots covering a full day, plus the explicit 24:00
 * "end of day" slot. Used as suggestions for the end-time AutoComplete
 * so customers can pick a common time without typing yet still type
 * any HH:mm value the back accepts.
 */
const END_TIME_SLOTS: string[] = (() => {
  const out: string[] = [];
  for (let h = 0; h < 24; h += 1) {
    for (const m of [0, 15, 30, 45]) {
      out.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  out.push('24:00');
  return out;
})();

/**
 * End-time picker for time_range / night conditions.
 *
 * Internally we store "00:00" because the V1/V2 evaluator uses that
 * token to mean "midnight = end of day" (and wraps to next-day 00:00
 * when end <= start). The DISPLAYED value is "24:00" so customers
 * reading "00:00 → 00:00" don't mistake a full-day band for a
 * zero-length one. Accepts both "24:00" and "00:00" as input — both
 * stored as "00:00".
 *
 * Built on AutoComplete so the field still offers a dropdown of common
 * quarter-hour slots while keeping free typing for arbitrary values.
 */
const TimeBandInput: React.FC<{
  value: string | null | undefined;
  onChange: (next: string | null) => void;
  endOfDay?: boolean;
}> = ({ value, onChange, endOfDay = false }) => {
  const toDisplay = (v: string | null | undefined): string =>
    endOfDay && v === '00:00' ? '24:00' : (v ?? '');
  const [draft, setDraft] = React.useState<string>(toDisplay(value));
  React.useEffect(() => {
    setDraft(toDisplay(value));
  }, [value]);

  const normalize = (raw: string): { stored: string | null; valid: boolean } => {
    const trimmed = raw.trim();
    if (trimmed === '') return { stored: null, valid: true };
    const m = trimmed.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return { stored: null, valid: false };
    const h = parseInt(m[1], 10);
    const mi = parseInt(m[2], 10);
    if (endOfDay && h === 24 && mi === 0) return { stored: '00:00', valid: true };
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return { stored: null, valid: false };
    return {
      stored: `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`,
      valid: true,
    };
  };

  const commit = (raw: string) => {
    const { stored, valid } = normalize(raw);
    if (!valid) {
      // revert to last valid display so the field never holds garbage.
      setDraft(toDisplay(value));
      return;
    }
    onChange(stored);
  };

  const slots = endOfDay ? END_TIME_SLOTS : END_TIME_SLOTS.filter((s) => s !== '24:00');

  return (
    <AutoComplete
      value={draft}
      onChange={(v) => setDraft(typeof v === 'string' ? v : '')}
      onSelect={(v) => {
        // onSelect fires when the user clicks a suggestion; commit
        // immediately instead of waiting for blur.
        const raw = typeof v === 'string' ? v : '';
        setDraft(raw);
        commit(raw);
      }}
      onBlur={() => commit(draft)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit(draft);
        }
      }}
      options={slots.map((slot) => ({ value: slot }))}
      filterOption={(input, option) => {
        // When the input is empty OR matches an existing slot exactly
        // (= user just opened the field on its current value), show
        // every slot so they can pick another one. Otherwise filter
        // by substring so typing "08" narrows to 08:00/08:15/...
        if (input === '' || slots.includes(input)) return true;
        const v = String(option?.value ?? '');
        return v.includes(input);
      }}
      placeholder="HH:mm"
      style={{ width: 110 }}
      backfill
    />
  );
};

interface Props {
  className?: string;
  condition: IHrRuleV2Condition;
  onChange: (next: IHrRuleV2Condition) => void;
  onRemove: () => void;
}

const NUMERIC_TYPES: ConditionType[] = [
  'duration_day',
  'duration_week',
  'duration_month',
  'duration_cycle',
  'consecutive_days',
  'consecutive_days_in_window',
  'worked_days_in_period',
  'late_ends_in_week',
  'rest_between_shifts',
  'shift_duration',
  'split_shift_pause',
  'age',
];

const PARAM_KEY_BY_TYPE: Record<string, string> = {
  duration_day: 'hours',
  duration_week: 'hours',
  duration_month: 'hours',
  duration_cycle: 'hours',
  consecutive_days: 'days',
  consecutive_days_in_window: 'days',
  worked_days_in_period: 'days',
  // how many of the week's shifts end late; the time is the condition's own `time`
  late_ends_in_week: 'count',
  rest_between_shifts: 'hours',
  shift_duration: 'hours',
  split_shift_pause: 'hours',
  age: 'years',
};

// Index = V2 weekday value (0=Sunday, Carbon::dayOfWeek convention).
// Full-name keys only: GLOBAL.MON / GLOBAL.TUE do not exist in the
// locale files, so short keys silently fell back to the untranslated
// default ("MON").
const WEEKDAY_LABELS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const CONTRACT_TYPES = ['student', 'worker', 'employee', 'flexi', 'interim', 'cdi', 'cdd'];

const ConditionRow: React.FC<Props> = ({ className, condition, onChange, onRemove }) => {
  const { t } = useTranslation();
  const { userCategories, sections, features } = useAppState();
  const { codes: payrollCodes, loading: codesLoading } = useAvailableCodes();
  const sectionsEnabled = hasFeature(features, FeatureSlug.SECTIONS);

  const update = (patch: Partial<IHrRuleV2Condition>) => onChange({ ...condition, ...patch });
  const updateValue = (patch: Record<string, unknown>) =>
    onChange({ ...condition, value_json: { ...condition.value_json, ...patch } });

  const isNumeric = NUMERIC_TYPES.includes(condition.condition_type);
  const numericKey = PARAM_KEY_BY_TYPE[condition.condition_type] ?? 'value';
  const numericKeyLabel = t(`HR.RULES_V2.UNITS.${numericKey.toUpperCase()}`, numericKey);

  // duration_day / duration_week can compare against the employee's
  // contractual hours instead of a fixed number (BUG-4619). The threshold
  // is then resolved per employee by the back: weekly contractual hours for
  // duration_week, weekly hours / contractual days for duration_day. Stored
  // as value_json.use_contract; the literal `hours` is dropped.
  const supportsContract =
    condition.condition_type === 'duration_day' || condition.condition_type === 'duration_week';
  const useContract = Boolean(condition.value_json.use_contract);
  const absenceMode = (condition.value_json.absence_mode as string) ??
    ((condition.value_json.absence_codes as string[] | undefined)?.length ? 'selected' : 'none');

  // worked_days_in_period: period selector (week/month) + an optional
  // contractual-days threshold (profile_hr.hr_days_week) on the weekly period.
  const wdPeriod = (condition.value_json.period as string) ?? 'week';
  const wdContract = wdPeriod === 'week' && Boolean(condition.value_json.use_contract);

  // Operators offered for the current condition type. Empty (or
  // boolean-flag) -> hide the operator dropdown entirely.
  const isBooleanFlag = BOOLEAN_FLAG_CONDITION_TYPES.includes(condition.condition_type);
  // date_range carries its own date pickers and no comparison operator.
  const hideOperator = isBooleanFlag || condition.condition_type === 'date_range';
  const allowedOps =
    ALLOWED_OPERATORS_BY_CONDITION_TYPE[condition.condition_type] ?? OPERATORS;

  // The dropdown lists the curated `VISIBLE_CONDITION_TYPES`, but we
  // make sure the rule's existing type still appears even if it's
  // hidden from creation (so editing legacy rules with e.g.
  // `consecutive_days_in_window` doesn't break).
  // `section` is only offered when the SECTIONS feature is enabled on the
  // department. An existing rule already using `section` still shows its
  // type (appended below) so it stays editable even if the feature is off.
  const baseTypes = (VISIBLE_CONDITION_TYPES as readonly string[]).filter(
    (ty) => ty !== 'section' || sectionsEnabled,
  );
  const typeOptions = baseTypes.includes(condition.condition_type)
    ? baseTypes
    : [...baseTypes, condition.condition_type];

  // When the condition type changes, snap the operator to the first
  // allowed value so we don't end up in an invalid state ("weekday +
  // strictement supérieur à").
  const handleTypeChange = (next: ConditionType) => {
    const allowed = ALLOWED_OPERATORS_BY_CONDITION_TYPE[next] ?? OPERATORS;
    const nextOp = (allowed as readonly Operator[]).includes(condition.operator)
      ? condition.operator
      : (allowed[0] ?? 'eq');
    // Boolean-flag conditions (holiday / eve / day_after / is_absence)
    // default to "yes" and persist it, so a rule saved without touching the
    // checkbox still ships a non-empty value_json.
    const nextValue: Record<string, unknown> = BOOLEAN_FLAG_CONDITION_TYPES.includes(next) ? { value: true } : {};
    onChange({ ...condition, condition_type: next, operator: nextOp, value_json: nextValue });
  };

  return (
    <div className={className}>
      <div className="row">
        <Select<ConditionType>
          value={condition.condition_type}
          onChange={handleTypeChange}
          showSearch
          className="type-select"
          optionFilterProp="label"
          optionLabelProp="label"
          dropdownMatchSelectWidth={420}
          getPopupContainer={(el) => el.parentElement || document.body}
        >
          {typeOptions.map((type) => {
            const label = t(`HR.RULES_V2.CONDITION_TYPES.${type.toUpperCase()}`, type);
            const desc = t(`HR.RULES_V2.CONDITION_TYPE_DESC.${type.toUpperCase()}`, '');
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

        {!hideOperator && (
          <Select<Operator>
            value={condition.operator}
            onChange={(v) => update({ operator: v })}
            className="op-select"
            getPopupContainer={(el) => el.parentElement || document.body}
            optionLabelProp="label"
            dropdownMatchSelectWidth={260}
          >
            {allowedOps.map((op) => (
              <Select.Option
                key={op}
                value={op}
                label={
                  <span>
                    <strong>{operatorLabel(op)}</strong>
                  </span>
                }
              >
                <div className="opt-row">
                  <span className="opt-symbol">{operatorLabel(op)}</span>
                  <span className="opt-desc">{t(operatorTooltipKey(op), op)}</span>
                </div>
              </Select.Option>
            ))}
          </Select>
        )}

        <div className="value">
          {isNumeric && supportsContract && (
            <div className="threshold">
              <Select<'fixed' | 'contract'>
                value={useContract ? 'contract' : 'fixed'}
                onChange={(mode) =>
                  onChange({
                    ...condition,
                    value_json: {
                      ...(condition.condition_type === 'duration_week' ? { absence_codes: condition.value_json.absence_codes ?? [], ...(condition.value_json.absence_mode ? { absence_mode: condition.value_json.absence_mode } : {}) } : {}),
                      ...(mode === 'contract' ? { use_contract: true } : {}),
                    },
                  })
                }
                className="threshold-mode"
                getPopupContainer={(el) => el.parentElement || document.body}
                dropdownMatchSelectWidth={260}
              >
                <Select.Option value="fixed">
                  {t('HR.RULES_V2.THRESHOLD.MODE_FIXED', 'Valeur fixe')}
                </Select.Option>
                <Select.Option value="contract">
                  {condition.condition_type === 'duration_week'
                    ? t('HR.RULES_V2.THRESHOLD.MODE_CONTRACT_WEEK', 'Heures contractuelles / semaine')
                    : t('HR.RULES_V2.THRESHOLD.MODE_CONTRACT_DAY', 'Heures contractuelles / jour')}
                </Select.Option>
              </Select>

              {!useContract && (
                <InputNumber
                  value={(condition.value_json[numericKey] as number) ?? undefined}
                  onChange={(v) => updateValue({ [numericKey]: v })}
                  min={0}
                  placeholder={numericKeyLabel}
                  addonAfter={numericKeyLabel}
                  className="hours-input"
                />
              )}

              {useContract && (
                <>
                  <Tooltip title={t('HR.RULES_V2.THRESHOLD.OFFSET_TOOLTIP', 'Decalage en heures (+/-) applique au seuil contractuel. Ex: +2 pour cibler les heures sup au-dela de 2h.')}>
                    <InputNumber
                      value={(condition.value_json.offset as number) ?? undefined}
                      onChange={(v) => updateValue({ offset: v ?? 0 })}
                      step={0.5}
                      placeholder="+/- h"
                      addonAfter="h"
                      className="offset-input"
                    />
                  </Tooltip>
                  <Tooltip
                    title={
                      condition.condition_type === 'duration_week'
                        ? t('HR.RULES_V2.THRESHOLD.CONTRACT_WEEK_HINT', 'Seuil par employe = heures contractuelles hebdomadaires.')
                        : t('HR.RULES_V2.THRESHOLD.CONTRACT_DAY_HINT', 'Seuil par employe = heures contractuelles hebdomadaires / jours contractuels (ex: 40/5 = 8h).')
                    }
                  >
                    <i className="icon-info-circled contract-info" />
                  </Tooltip>
                </>
              )}
            </div>
          )}

          {condition.condition_type === 'duration_week' && (
            <div style={{ marginTop: 8 }}>
              <div>{t('HR.RULES_V2.WEEKLY_ABSENCES.LABEL', 'Codes d’absence à inclure dans le total hebdomadaire')}</div>
              <Select
                aria-label={t('HR.RULES_V2.WEEKLY_ABSENCES.MODE', 'Absences incluses')}
                value={absenceMode}
                onChange={(mode: string) => updateValue({ absence_mode: mode, absence_codes: mode === 'selected' ? (condition.value_json.absence_codes ?? []) : [] })}
                style={{ width: '100%', marginBottom: 8 }}
                getPopupContainer={(el) => el.parentElement || document.body}
              >
                <Select.Option value="none">{t('HR.RULES_V2.WEEKLY_ABSENCES.NONE', 'Aucune absence')}</Select.Option>
                <Select.Option value="selected">{t('HR.RULES_V2.WEEKLY_ABSENCES.SELECTED', 'Certains codes d’absence')}</Select.Option>
                <Select.Option value="all">{t('HR.RULES_V2.WEEKLY_ABSENCES.ALL', 'Tous les codes d’absence')}</Select.Option>
              </Select>
              {absenceMode === 'selected' && <Select
                mode="tags"
                aria-label={t('HR.RULES_V2.WEEKLY_ABSENCES.LABEL', 'Codes d’absence à inclure dans le total hebdomadaire')}
                value={(condition.value_json.absence_codes as string[]) ?? []}
                onChange={(codes: string[]) => updateValue({ absence_codes: codes })}
                loading={codesLoading}
                placeholder={t('HR.RULES_V2.WEEKLY_ABSENCES.EMPTY', 'Aucune absence — heures travaillées uniquement')}
                style={{ minWidth: 300, width: '100%' }}
                optionFilterProp="children"
                getPopupContainer={(el) => el.parentElement || document.body}
              >
                {payrollCodes.filter((code, index, all) => all.findIndex((c) => c.code === code.code) === index).map((code) => (
                  <Select.Option key={code.code} value={code.code}>
                    {code.code} — {code.name}
                  </Select.Option>
                ))}
              </Select>}
              <small>{absenceMode === 'all'
                ? t('HR.RULES_V2.WEEKLY_ABSENCES.ALL_HINT', 'Toutes les heures d’absence de la semaine sont incluses, y compris les nouveaux codes créés ensuite.')
                : t('HR.RULES_V2.WEEKLY_ABSENCES.HINT', 'Sélectionnez ou saisissez les codes affichés sur la fiche de paie. Seules les absences portant ces codes sont comptées. Sans sélection, le calcul reste inchangé.')}</small>
            </div>
          )}

          {/* late ends: the time a shift must end after (a shift past midnight counts),
              then how many of the week's shifts do, in the numeric box below */}
          {condition.condition_type === 'late_ends_in_week' && (
            <>
              <span className="time-label">{t('HR.RULES_V2.LATE_ENDS_AFTER', 'Finit après')}</span>
              <TimeBandInput
                value={(condition.value_json.time as string | null | undefined) ?? ''}
                onChange={(next) => updateValue({ time: next })}
              />
            </>
          )}

          {isNumeric && !supportsContract && condition.condition_type !== 'worked_days_in_period' && (
            <InputNumber
              value={(condition.value_json[numericKey] as number) ?? undefined}
              onChange={(v) => updateValue({ [numericKey]: v })}
              min={0}
              placeholder={numericKeyLabel}
              addonAfter={numericKeyLabel}
              style={{ minWidth: 130 }}
            />
          )}

          {condition.condition_type === 'worked_days_in_period' && (
            <div className="threshold">
              <Select
                value={wdPeriod}
                onChange={(p) =>
                  onChange({
                    ...condition,
                    value_json:
                      p === 'month'
                        ? { period: 'month', days: condition.value_json.days }
                        : { ...condition.value_json, period: 'week' },
                  })
                }
                style={{ minWidth: 130 }}
                getPopupContainer={(el) => el.parentElement || document.body}
              >
                <Select.Option value="week">{t('HR.RULES_V2.PERIOD.WEEK', 'Semaine')}</Select.Option>
                <Select.Option value="month">{t('HR.RULES_V2.PERIOD.MONTH', 'Mois')}</Select.Option>
              </Select>

              {wdPeriod === 'week' && (
                <Select<'fixed' | 'contract'>
                  value={wdContract ? 'contract' : 'fixed'}
                  onChange={(m) =>
                    onChange({
                      ...condition,
                      value_json: m === 'contract' ? { period: 'week', use_contract: true } : { period: 'week' },
                    })
                  }
                  className="threshold-mode"
                  getPopupContainer={(el) => el.parentElement || document.body}
                  dropdownMatchSelectWidth={260}
                >
                  <Select.Option value="fixed">{t('HR.RULES_V2.THRESHOLD.MODE_FIXED', 'Valeur fixe')}</Select.Option>
                  <Select.Option value="contract">
                    {t('HR.RULES_V2.THRESHOLD.MODE_CONTRACT_DAYS_WEEK', 'Jours contractuels / semaine')}
                  </Select.Option>
                </Select>
              )}

              {!wdContract && (
                <InputNumber
                  value={(condition.value_json.days as number) ?? undefined}
                  onChange={(v) => updateValue({ days: v })}
                  min={0}
                  placeholder={numericKeyLabel}
                  addonAfter={numericKeyLabel}
                  className="hours-input"
                />
              )}

              {wdContract && (
                <>
                  <Tooltip title={t('HR.RULES_V2.THRESHOLD.OFFSET_TOOLTIP', 'Decalage (+/-) applique au seuil contractuel.')}>
                    <InputNumber
                      value={(condition.value_json.offset as number) ?? undefined}
                      onChange={(v) => updateValue({ offset: v ?? 0 })}
                      step={1}
                      placeholder="+/- j"
                      addonAfter={numericKeyLabel}
                      className="offset-input"
                    />
                  </Tooltip>
                  <Tooltip title={t('HR.RULES_V2.THRESHOLD.CONTRACT_DAYS_WEEK_HINT', 'Seuil par employe = jours contractuels par semaine (profile_hr).')}>
                    <i className="icon-info-circled contract-info" />
                  </Tooltip>
                </>
              )}
            </div>
          )}

          {condition.condition_type === 'consecutive_days_in_window' && (
            <InputNumber
              value={(condition.value_json.window_days as number) ?? undefined}
              onChange={(v) => updateValue({ window_days: v })}
              min={1}
              addonAfter={t('GLOBAL.WINDOW', 'window')}
              style={{ minWidth: 140 }}
            />
          )}

          {(condition.condition_type === 'time_range' || condition.condition_type === 'night') && (
            <>
              {/* Inline labels for the night band so the user remembers
                  these are the START and END hours of the night
                  premium, not arbitrary boundaries. */}
              <span className="time-label">{t('HR.RULES_V2.TIME_START', 'Début')}</span>
              <TimeBandInput
                value={(condition.value_json.start as string | null | undefined) ?? ''}
                onChange={(next) => updateValue({ start: next })}
              />
              <span className="time-label">{t('HR.RULES_V2.TIME_END', 'Fin')}</span>
              <TimeBandInput
                value={(condition.value_json.end as string | null | undefined) ?? ''}
                onChange={(next) => updateValue({ end: next })}
                endOfDay
              />
            </>
          )}

          {condition.condition_type === 'weekday' && (
            <Select
              mode="multiple"
              value={(condition.value_json.days as number[]) ?? []}
              onChange={(v) => updateValue({ days: v })}
              placeholder={t('GLOBAL.DAYS', 'days')}
              style={{ minWidth: 280 }}
              getPopupContainer={(el) => el.parentElement || document.body}
            >
              {WEEKDAY_LABELS.map((label, i) => (
                <Select.Option key={i} value={i}>
                  {t(`GLOBAL.${label}`, label)}
                </Select.Option>
              ))}
            </Select>
          )}

          {isBooleanFlag && (
            <Checkbox
              checked={(condition.value_json.value as boolean) ?? true}
              onChange={(e) => updateValue({ value: e.target.checked })}
            >
              {t('GLOBAL.YES')}
            </Checkbox>
          )}

          {condition.condition_type === 'section' && (
            <Select<(string | number)[]>
              mode="multiple"
              value={(condition.value_json.section_ids as (string | number)[]) ?? []}
              onChange={(v) =>
                updateValue({ section_ids: v.map((s) => Number(s)).filter((n) => Number.isFinite(n)) })
              }
              placeholder={t('HR.RULES_V2.SECTION_PLACEHOLDER', 'Sections')}
              style={{ minWidth: 280 }}
              optionFilterProp="children"
              showSearch
              getPopupContainer={(el) => el.parentElement || document.body}
            >
              {((sections ?? []) as { id?: string | number; name?: string; section_name?: string }[]).map((s) => (
                <Select.Option key={String(s.id)} value={String(s.id)}>
                  {s.name ?? s.section_name ?? String(s.id)}
                </Select.Option>
              ))}
            </Select>
          )}

          {condition.condition_type === 'absence_type' && (
            <Select
              mode="multiple"
              value={(condition.value_json.types as string[]) ?? []}
              onChange={(v) => updateValue({ types: v })}
              placeholder={t('HR.RULES_V2.ABSENCE_TYPE_PLACEHOLDER', "Types d'absence")}
              style={{ minWidth: 280 }}
              getPopupContainer={(el) => el.parentElement || document.body}
            >
              {ABSENCE_TYPES.map((a) => (
                <Select.Option key={a} value={a}>
                  {t(`HR.RULES_V2.ABSENCE_TYPES.${a.toUpperCase()}`, a)}
                </Select.Option>
              ))}
            </Select>
          )}

          {condition.condition_type === 'date_range' && (
            <>
              <span className="time-label">{t('HR.RULES_V2.DATE_START', 'Du')}</span>
              <DatePicker
                value={condition.value_json.start ? moment(condition.value_json.start as string, 'YYYY-MM-DD') : undefined}
                onChange={(m) => updateValue({ start: m ? m.format('YYYY-MM-DD') : null })}
                format="DD/MM/YYYY"
                placeholder={t('HR.RULES_V2.DATE_START', 'Du')}
                getPopupContainer={(el) => el.parentElement || document.body}
              />
              <span className="time-label">{t('HR.RULES_V2.DATE_END', 'Au')}</span>
              <DatePicker
                value={condition.value_json.end ? moment(condition.value_json.end as string, 'YYYY-MM-DD') : undefined}
                onChange={(m) => updateValue({ end: m ? m.format('YYYY-MM-DD') : null })}
                format="DD/MM/YYYY"
                placeholder={t('HR.RULES_V2.DATE_END_OPTIONAL', 'Au (optionnel)')}
                getPopupContainer={(el) => el.parentElement || document.body}
              />
            </>
          )}

          {condition.condition_type === 'user_category' &&
            (() => {
              const selectedIds = (condition.value_json.category_ids as (string | number)[]) ?? [];
              const aiLabels = (condition.value_json.category_labels as string[]) ?? [];
              const stateCategories = (userCategories ?? []) as { id: string | number; name: string }[];

              // Merge: app-state categories + selected ids that aren't in
              // state (AI prefill, V1-migrated rules pointing to inactive
              // categories). Label falls back to category_labels[i], then
              // to the bare id - NOT '#'-prefixed, that reads as a colour
              // code in the multi-select tags.
              const merged: { id: string; name: string }[] = stateCategories.map((c) => ({
                id: String(c.id),
                name: c.name,
              }));
              selectedIds.forEach((id, i) => {
                const sid = String(id);
                if (!merged.find((c) => c.id === sid)) {
                  merged.push({ id: sid, name: aiLabels[i] ?? sid });
                }
              });

              return (
                <Select<string[]>
                  mode="multiple"
                  value={selectedIds.map((id) => String(id))}
                  onChange={(v) =>
                    updateValue({
                      category_ids: v.map((s) => Number(s)).filter((n) => Number.isFinite(n)),
                    })
                  }
                  placeholder={t('HR.RULES_V2.CONDITION_TYPES.USER_CATEGORY', 'categories')}
                  style={{ minWidth: 280 }}
                  optionFilterProp="children"
                  showSearch
                  getPopupContainer={(el) => el.parentElement || document.body}
                >
                  {merged.map((cat) => (
                    <Select.Option key={cat.id} value={cat.id}>
                      {cat.name}
                    </Select.Option>
                  ))}
                </Select>
              );
            })()}

          {condition.condition_type === 'contract_type' && (
            <Select
              mode="multiple"
              value={(condition.value_json.types as string[]) ?? []}
              onChange={(v) => updateValue({ types: v })}
              placeholder={t('HR.RULES_V2.CONTRACT_TYPE_PLACEHOLDER', 'Types de contrat')}
              style={{ minWidth: 280 }}
              getPopupContainer={(el) => el.parentElement || document.body}
            >
              {CONTRACT_TYPES.map((c) => (
                <Select.Option key={c} value={c}>
                  {t(`HR.RULES_V2.CONTRACT_TYPES.${c.toUpperCase()}`, c)}
                </Select.Option>
              ))}
            </Select>
          )}

          {condition.condition_type === 'regime' && (
            <Select
              value={(condition.value_json.regime as string) ?? undefined}
              onChange={(v) => updateValue({ regime: v })}
              placeholder={t('HR.RULES_V2.REGIME_PLACEHOLDER', 'Régime')}
              style={{ minWidth: 180 }}
              getPopupContainer={(el) => el.parentElement || document.body}
            >
              <Select.Option value="FULL">
                {t('HR.RULES_V2.REGIMES.FULL', 'Temps plein')}
              </Select.Option>
              <Select.Option value="PART">
                {t('HR.RULES_V2.REGIMES.PART', 'Temps partiel')}
              </Select.Option>
            </Select>
          )}
        </div>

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
    </div>
  );
};

export default styled(ConditionRow)`
  background: #fff;
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 12px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    border-color: #d9e3f0;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .type-select {
    min-width: 220px;
  }

  .op-select {
    min-width: 90px;
  }

  .value {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    flex: 1;
  }

  .arrow {
    color: #999;
    font-weight: 600;
  }

  .time-label {
    color: #5a6477;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    font-weight: 600;
  }

  .threshold {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 8px;
  }

  .threshold .threshold-mode {
    min-width: 180px;
  }

  .threshold .hours-input {
    width: 120px;
    flex: none;
  }

  .threshold .offset-input {
    width: 110px;
    flex: none;
  }

  .contract-info {
    color: #8a94a6;
    font-size: 16px;
    cursor: help;
  }

  .contract-info:hover {
    color: #5a6477;
  }

  /* Inline option layout shared across condition + operator
     dropdowns. AntD portals the popup into the element returned by
     getPopupContainer (here: the row's parentElement), so these
     selectors apply via the .ant-select-item-option-content wrapper
     AntD adds around our children. */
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

  .opt-row .opt-symbol {
    font-weight: 600;
    color: #1f2937;
    font-family: ui-monospace, monospace;
  }

  .opt-row .opt-desc {
    font-size: 12px;
    color: #6b7280;
    white-space: normal;
  }

  .remove-btn {
    margin-left: auto;
  }
`;
