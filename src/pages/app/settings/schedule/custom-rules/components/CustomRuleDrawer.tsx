import React, { FC, useEffect, useState } from 'react';
import styled from 'styled-components';
import { handleError } from '@/utils';
import { client } from '@/ReactQueryProvider';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Drawer, Form, message, Space } from 'antd';
import { FormInput, FormSwitch } from '@/pages/app/components/form';
import { CreateCustomRulePayload, CustomRule, CustomRuleClause, CustomRuleVocabulary } from '../types';
import {
  buildFieldErrors,
  findConstraintMetric,
  getRuleLevelErrors,
  getValidationErrors,
  isForbiddenError,
} from '../utils';
import { useCreateCustomRule, useUpdateCustomRule } from '../hooks';
import ClauseCard from './clause/ClauseCard';
import { emptyClause, FormClause } from './clause/types';

const DEFAULT_MAX_CLAUSES = 3;

type CustomRuleDrawerProps = {
  rule: CustomRule | undefined | null;
  vocabulary: CustomRuleVocabulary | undefined;
  nightStart?: string;
  nightEnd?: string;
  onClose: () => void;
  className?: string;
};

type FormValues = {
  name: string;
  active: boolean;
  clauses: FormClause[];
};

const CustomRuleDrawer: FC<CustomRuleDrawerProps> = ({ rule, vocabulary, nightStart, nightEnd, onClose, className }) => {
  const [form] = Form.useForm<FormValues>();
  const { t } = useTranslation();
  const [ruleErrors, setRuleErrors] = useState<string[]>([]);

  const maxClauses = vocabulary?.maxClauses ?? DEFAULT_MAX_CLAUSES;

  const handleClose = () => {
    form.resetFields();
    setRuleErrors([]);
    onClose();
  };

  const handleMutationError = (error: unknown) => {
    const validation = getValidationErrors(error);
    if (validation) {
      form.setFields(buildFieldErrors(validation, t));
      setRuleErrors(getRuleLevelErrors(validation));
      return;
    }
    if (isForbiddenError(error)) {
      message.warning(t('custom-rules.errors.moved'));
      client.invalidateQueries({ queryKey: ['custom-rules'] });
      handleClose();
      return;
    }
    handleError(error);
  };

  const { createCustomRule, isLoading: creating } = useCreateCustomRule(() => {
    message.success(t('custom-rules.success-create'));
    handleClose();
  }, handleMutationError);

  const { updateCustomRule, isLoading: updating } = useUpdateCustomRule(() => {
    message.success(t('custom-rules.success-update'));
    handleClose();
  }, handleMutationError);

  const submitting = creating || updating;

  useEffect(() => {
    if (rule === null) return;
    setRuleErrors([]);
    form.resetFields();
    if (rule === undefined) {
      form.setFieldsValue({ active: true, clauses: [emptyClause()] } as FormValues);
    } else {
      form.setFieldsValue({
        name: rule.name,
        active: rule.active,
        clauses: rule.clauses?.length
          ? rule.clauses.map((clause) => ({
              hardFail: clause.hardFail,
              condition: { ...clause.condition },
              constraint: { ...clause.constraint },
            }))
          : [emptyClause()],
      } as FormValues);
    }
  }, [rule]);

  const onFinish = (values: FormValues) => {
    if (!vocabulary) return;

    const payloadClauses: CustomRuleClause[] = (values.clauses ?? []).map((clause) => {
      const metric = findConstraintMetric(vocabulary, clause?.constraint?.metric);
      const metricType = metric ? vocabulary.valueTypes[metric.valueType] : undefined;
      const metricHasValue = !!metricType && metricType.widget !== 'toggle';
      const rawValue = clause?.constraint?.value;

      return {
        condition: {
          subject: clause?.condition?.subject as string,
          operator: clause?.condition?.operator as string,
          value: clause?.condition?.value as string[] | number | number[],
        },
        constraint: {
          metric: clause?.constraint?.metric as string,
          operator: clause?.constraint?.operator as string,
          value: !metricHasValue
            ? null
            : Array.isArray(rawValue)
            ? ([rawValue[0], rawValue[1]] as number[] | string[])
            : (rawValue as number),
        },
        hardFail: !!clause?.hardFail,
      };
    });

    const payload: CreateCustomRulePayload = {
      name: values.name,
      active: values.active ?? true,
      pos: rule?.pos ?? 0,
      clauses: payloadClauses,
    };

    setRuleErrors([]);
    if (rule === undefined) {
      createCustomRule(payload);
    } else if (rule) {
      updateCustomRule({ ruleId: rule.id, payload });
    }
  };

  return (
    <StyledDrawer
      title={rule === undefined ? t('custom-rules.create') : t('custom-rules.edit')}
      placement="right"
      width={920}
      onClose={handleClose}
      className={className}
      visible={rule !== null}
      footer={
        <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={handleClose}>{t('GLOBAL.CANCEL')}</Button>
          <Button type="primary" loading={submitting} onClick={() => form.submit()}>
            {t('GLOBAL.SAVE')}
          </Button>
        </Space>
      }
    >
      {rule?.corrupt && (
        <Alert className="rule-alert" type="warning" showIcon message={t('custom-rules.corrupt.banner')} />
      )}
      {ruleErrors.map((error, index) => (
        <Alert className="rule-alert" key={`rule_error_${index}`} type="error" showIcon message={error} />
      ))}

      <Form form={form} layout="vertical" requiredMark={false} onFinish={onFinish} size="large">
        <section className="section">
          <h3>{t('GLOBAL.GENERAL')}</h3>
          <FormInput
            name="name"
            label={t('custom-rules.fields.name')}
            placeholder={t('custom-rules.fields.name-placeholder')}
            inputProps={{ maxLength: 120 }}
            formItemProps={{ rules: [{ required: true, message: t('custom-rules.errors.name') as string }] }}
          />
          <div className="settings-row">
            <FormSwitch name="active" label={t('custom-rules.fields.active')} />
          </div>
        </section>

        <section className="section">
          <header className="section-header">
            <h3>{t('custom-rules.clauses.title')}</h3>
            <span className="hint">{t('custom-rules.clauses.hint')}</span>
          </header>

          <Form.List name="clauses">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field, index) => (
                  <React.Fragment key={field.key}>
                    {index > 0 && (
                      <div className="clause-and">
                        <span>{t('custom-rules.clauses.and')}</span>
                      </div>
                    )}
                    <ClauseCard
                      form={form}
                      index={index}
                      fieldName={field.name}
                      vocabulary={vocabulary}
                      removable={fields.length > 1}
                      onRemove={() => remove(index)}
                      nightStart={nightStart}
                      nightEnd={nightEnd}
                    />
                  </React.Fragment>
                ))}
                <Button
                  className="add-clause"
                  type="dashed"
                  block
                  disabled={fields.length >= maxClauses}
                  onClick={() => add(emptyClause())}
                >
                  + {t('custom-rules.clauses.add')}
                </Button>
                {fields.length >= maxClauses && (
                  <div className="max-clauses-hint">{t('custom-rules.clauses.max-reached', { max: maxClauses })}</div>
                )}
              </>
            )}
          </Form.List>
        </section>
      </Form>
    </StyledDrawer>
  );
};

const StyledDrawer = styled(Drawer)`
  .ant-drawer-body {
    background: rgb(240, 245, 250);
    padding: 24px;
    margin-bottom: 0;
  }

  .rule-alert {
    margin-bottom: 16px;
  }

  .section {
    background: #fff;
    border: 1px solid #eef0f3;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 16px;
  }

  .section > h3 {
    font-size: 13px;
    font-weight: 600;
    color: #666;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    margin: 0 0 16px 0;
  }

  .section-header {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-bottom: 16px;
  }

  .section-header h3 {
    font-size: 13px;
    font-weight: 600;
    color: #666;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    margin: 0;
  }

  .section-header .hint {
    color: #888;
    font-size: 12px;
    text-transform: none;
    letter-spacing: 0;
    font-weight: 400;
  }

  .settings-row {
    display: flex;
    gap: 48px;
  }

  .settings-row .ant-form-item {
    margin-bottom: 0;
  }

  .clause-and {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 4px 0 12px 0;

    &::before,
    &::after {
      content: '';
      flex: 1;
      border-top: 1px dashed #d3dae3;
    }

    span {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      color: #7c8794;
      background: #eef2f7;
      border-radius: 10px;
      padding: 2px 10px;
    }
  }

  .add-clause {
    margin-top: 4px;
  }

  .max-clauses-hint {
    margin-top: 6px;
    color: #888;
    font-size: 12px;
  }
`;

export const CustomRuleDrawerStyled = CustomRuleDrawer;

export default CustomRuleDrawer;
