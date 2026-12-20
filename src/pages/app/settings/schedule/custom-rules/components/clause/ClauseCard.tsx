import React, { FC, useEffect } from 'react';
import styled from 'styled-components';
import { Button, Form, Switch, Tooltip } from 'antd';
import { FormInstance } from 'antd/es/form';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/icon/Icon';
import { FormSelect } from '@/pages/app/components/form';
import { CustomRuleVocabulary } from '../../types';
import {
  conditionTargetsOnlyFreeShifts,
  findConditionSubject,
  findConstraintMetric,
  translateMetric,
  translateMetricDesc,
  translateOperator,
  translateOperatorDesc,
  translateScope,
  translateSubject,
  translateSubjectDesc,
  translateUnit,
  subjectOptionLabel,
} from '../../utils';
import { FormClause } from './types';
import { renderRuleSelectOption } from './ruleSelectOption';
import { ConditionValueField } from './ConditionValueField';
import { NumberControl } from './NumberControl';
import { TimeWindowControl } from './TimeWindowControl';

const formatNightTime = (value: string) => value.slice(0, 5);

type ClauseCardProps = {
  form: FormInstance;
  index: number;
  fieldName: number;
  vocabulary: CustomRuleVocabulary | undefined;
  removable: boolean;
  onRemove: () => void;
  nightStart?: string;
  nightEnd?: string;
};

const ClauseCard: FC<ClauseCardProps> = ({
  form,
  index,
  fieldName,
  vocabulary,
  removable,
  onRemove,
  nightStart,
  nightEnd,
}) => {
  const { t } = useTranslation();
  const clause = Form.useWatch(['clauses', index], form) as FormClause | undefined;

  const subject = findConditionSubject(vocabulary, clause?.condition?.subject);
  const subjectType = subject ? vocabulary?.valueTypes[subject.valueType] : undefined;
  const metric = findConstraintMetric(vocabulary, clause?.constraint?.metric);
  const metricType = metric ? vocabulary?.valueTypes[metric.valueType] : undefined;
  const metricHasValue = !!metricType && metricType.widget !== 'toggle';
  const freeShiftOnly = conditionTargetsOnlyFreeShifts(
    clause?.condition?.operator,
    clause?.condition?.value,
    subject?.options,
  );
  const availableMetrics = (vocabulary?.constraintMetrics ?? []).filter((m) => !freeShiftOnly || !m.requiresUser);

  useEffect(() => {
    if (freeShiftOnly && metric?.requiresUser) {
      form.setFields([
        { name: ['clauses', index, 'constraint', 'metric'], value: undefined, errors: [] },
        { name: ['clauses', index, 'constraint', 'operator'], value: undefined, errors: [] },
        { name: ['clauses', index, 'constraint', 'value'], value: undefined, errors: [] },
      ]);
    }
  }, [freeShiftOnly, metric]);

  const metricDesc = (key: string): string => {
    if (key === 'night_work' && nightStart && nightEnd) {
      return t('custom-rules.descriptions.night-work-hours', {
        start: formatNightTime(nightStart),
        end: formatNightTime(nightEnd),
      }) as string;
    }
    return translateMetricDesc(key, t);
  };

  const onSubjectChange = () => {
    form.setFields([
      { name: ['clauses', index, 'condition', 'operator'], value: undefined, errors: [] },
      { name: ['clauses', index, 'condition', 'value'], value: undefined, errors: [] },
    ]);
  };

  const onConditionOperatorChange = () => {
    form.setFields([{ name: ['clauses', index, 'condition', 'value'], value: undefined, errors: [] }]);
  };

  const onMetricChange = (value: string) => {
    const picked = findConstraintMetric(vocabulary, value);
    form.setFields([
      { name: ['clauses', index, 'constraint', 'operator'], value: picked?.defaultOperator, errors: [] },
      { name: ['clauses', index, 'constraint', 'value'], value: undefined, errors: [] },
    ]);
  };

  return (
    <StyledClauseCard>
      <div className="clause-header">
        <span className="clause-title">{t('custom-rules.clauses.clause', { index: index + 1 })}</span>
        <div className="clause-header-actions">
          <Tooltip title={t('custom-rules.clauses.hard-fail-hint')}>
            <label className="hard-fail-toggle">
              <span>{t('custom-rules.clauses.hard-fail')}</span>
              <Form.Item name={[fieldName, 'hardFail']} valuePropName="checked" noStyle>
                <Switch size="small" />
              </Form.Item>
            </label>
          </Tooltip>
          {removable && (
            <Tooltip title={t('custom-rules.clauses.remove')}>
              <Button size="small" danger type="text" onClick={onRemove}>
                <Icon icon={['fas', 'trash-can']} />
              </Button>
            </Tooltip>
          )}
        </div>
      </div>

      <div className="clause-part">
        <header className="clause-part-header">
          <h4>{t('custom-rules.sections.condition')}</h4>
          <span className="hint">{t('custom-rules.sections.condition-hint')}</span>
        </header>
        <div className="fields-row">
          <div className="field field--main">
            <FormSelect
              name={[fieldName, 'condition', 'subject']}
              label={t('custom-rules.fields.subject')}
              placeholder={t('custom-rules.fields.subject-placeholder')}
              formItemProps={{
                rules: [{ required: true, message: t('custom-rules.errors.condition.subject') as string }],
              }}
              selectProps={{
                onChange: onSubjectChange,
                optionLabelProp: 'label',
                optionFilterProp: 'label',
              }}
            >
              {(vocabulary?.conditionSubjects ?? []).map((s) =>
                renderRuleSelectOption(s.key, translateSubject(s.key, t), translateSubjectDesc(s.key, t)),
              )}
            </FormSelect>
          </div>

          {subject && subjectType && (
            <div className="field field--operator">
              <FormSelect
                name={[fieldName, 'condition', 'operator']}
                label={t('custom-rules.fields.operator')}
                placeholder={t('custom-rules.fields.operator-placeholder')}
                formItemProps={{
                  rules: [{ required: true, message: t('custom-rules.errors.condition.operator') as string }],
                }}
                selectProps={{
                  onChange: onConditionOperatorChange,
                  optionLabelProp: 'label',
                  optionFilterProp: 'label',
                }}
              >
                {subjectType.operators.map((op) =>
                  renderRuleSelectOption(op, translateOperator(op, t), translateOperatorDesc(op, t)),
                )}
              </FormSelect>
            </div>
          )}

          {subject && (
            <div className="field field--main">
              <ConditionValueField
                name={[fieldName, 'condition', 'value']}
                valueType={subjectType}
                options={subject.options.map((o) => ({
                  ...o,
                  label: subjectOptionLabel(subject.key, o.value, o.label, t),
                }))}
                operator={clause?.condition?.operator}
              />
            </div>
          )}
        </div>
      </div>

      <div className="clause-part">
        <header className="clause-part-header">
          <h4>{t('custom-rules.sections.constraint')}</h4>
          <span className="hint">{t('custom-rules.sections.constraint-hint')}</span>
        </header>
        <div className="fields-row">
          <div className="field field--main">
            <FormSelect
              name={[fieldName, 'constraint', 'metric']}
              label={t('custom-rules.fields.metric')}
              placeholder={t('custom-rules.fields.metric-placeholder')}
              formItemProps={{
                rules: [{ required: true, message: t('custom-rules.errors.constraint.metric') as string }],
              }}
              selectProps={{
                onChange: onMetricChange,
                optionLabelProp: 'label',
                optionFilterProp: 'label',
              }}
            >
              {availableMetrics.map((m) => renderRuleSelectOption(m.key, translateMetric(m.key, t), metricDesc(m.key)))}
            </FormSelect>
          </div>

          {metric && metricType && (
            <div className="field field--operator">
              <FormSelect
                name={[fieldName, 'constraint', 'operator']}
                label={t('custom-rules.fields.operator')}
                placeholder={t('custom-rules.fields.operator-placeholder')}
                formItemProps={{
                  rules: [{ required: true, message: t('custom-rules.errors.constraint.operator') as string }],
                }}
                selectProps={{
                  optionLabelProp: 'label',
                  optionFilterProp: 'label',
                }}
              >
                {metricType.operators.map((op) =>
                  renderRuleSelectOption(op, translateOperator(op, t), translateOperatorDesc(op, t)),
                )}
              </FormSelect>
            </div>
          )}

          {metric && metricHasValue && metricType?.widget === 'timerange' && (
            <div className="field field--main">
              <TimeWindowControl
                form={form}
                name={[fieldName, 'constraint', 'value']}
                valuePath={['clauses', index, 'constraint', 'value']}
                windowValue={clause?.constraint?.value}
              />
            </div>
          )}

          {metric && metricHasValue && metricType?.widget !== 'timerange' && (
            <div className="field field--main">
              <Form.Item
                label={t('custom-rules.fields.value')}
                required
                extra={
                  <span className="scope-hint">
                    {metric.unit && metricType?.widget === 'number' ? `${translateUnit(metric.unit, t)} · ` : ''}
                    {translateScope(metric.scope, t)}
                  </span>
                }
              >
                <NumberControl
                  name={[fieldName, 'constraint', 'value']}
                  operator={clause?.constraint?.operator}
                  errorKey="constraint.value"
                />
              </Form.Item>
            </div>
          )}
        </div>
      </div>
    </StyledClauseCard>
  );
};

const StyledClauseCard = styled.div`
  border: 1px solid #e3e8ee;
  border-radius: 10px;
  padding: 16px;
  margin-bottom: 12px;
  background: #fafcfe;

  .clause-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid #eef0f3;
  }

  .clause-title {
    font-weight: 600;
    color: #1f2937;
  }

  .clause-header-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .hard-fail-toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    color: #4b5563;
    font-size: 13px;
  }

  .clause-part {
    margin-bottom: 12px;
  }

  .clause-part-header {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-bottom: 10px;
  }

  .clause-part-header h4 {
    font-size: 12px;
    font-weight: 600;
    color: #666;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    margin: 0;
  }

  .clause-part-header .hint {
    color: #888;
    font-size: 12px;
    text-transform: none;
    letter-spacing: 0;
    font-weight: 400;
  }

  .fields-row {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    flex-wrap: wrap;
  }

  .fields-row .field {
    flex: 1 1 220px;
    min-width: 0;
  }

  .fields-row .field--operator {
    flex: 0 1 220px;
  }

  .fields-row .ant-form-item {
    margin-bottom: 0;
  }

  .between-inputs {
    display: flex;
    align-items: center;
    gap: 10px;

    .ant-input-number,
    .ant-picker {
      flex: 1;
    }
  }

  .between-separator {
    color: #888;
  }

  .scope-hint {
    color: #888;
    font-size: 12px;
  }

  .overnight-hint {
    color: #d46b08;
    font-size: 12px;
  }

  .ant-select-item-option-content {
    white-space: normal;
  }

  .opt-row {
    display: flex;
    flex-direction: column;
    gap: 1px;
    line-height: 1.3;
    padding: 2px 0;
  }

  .opt-row .opt-label {
    font-weight: 500;
    color: #1f2937;
  }

  .opt-row .opt-desc {
    font-size: 12px;
    color: #8c8c8c;
    white-space: normal;
  }
`;

export default ClauseCard;
