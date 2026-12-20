import React, { FC } from 'react';
import { Form } from 'antd';
import { useTranslation } from 'react-i18next';
import { FormInput, FormSelect } from '@/pages/app/components/form';
import { CustomRuleOption, CustomRuleValueTypeMeta } from '../../types';
import { NumberControl } from './NumberControl';

type ConditionValueFieldProps = {
  name: (string | number)[];
  valueType: CustomRuleValueTypeMeta | undefined;
  options: CustomRuleOption[];
  operator: string | undefined;
};

export const ConditionValueField: FC<ConditionValueFieldProps> = ({ name, valueType, options, operator }) => {
  const { t } = useTranslation();

  if (!valueType) return null;
  const rules = [{ required: true, message: t('custom-rules.errors.condition.value') as string }];

  switch (valueType.widget) {
    case 'multiselect':
      return (
        <FormSelect
          name={name}
          label={t('custom-rules.fields.value')}
          placeholder={t('custom-rules.fields.value-placeholder')}
          formItemProps={{ rules }}
          selectProps={{
            mode: 'multiple',
            optionFilterProp: 'label',
            options: options.map((o) => ({ value: o.value, label: o.label })),
          }}
        />
      );
    case 'number':
      return (
        <Form.Item label={t('custom-rules.fields.value')} required>
          <NumberControl name={name} operator={operator} errorKey="condition.value" />
        </Form.Item>
      );
    case 'toggle':
      return null;
    case 'text':
    default:
      return (
        <FormInput
          name={name}
          label={t('custom-rules.fields.value')}
          placeholder={t('custom-rules.fields.value-placeholder')}
          formItemProps={{ rules }}
        />
      );
  }
};
