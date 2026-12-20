import { CONTENT_LANGUAGES } from '@/pages/app/team/recruitment/constants';
import { FormField } from '@/pages/app/team/recruitment/types';
import { Checkbox, Form, Input, Select } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';
import { formatDateMaskInput, isCompleteMaskedDate } from './utils/dateMask';

export const ConsentItem = styled(Form.Item)`
  &&& {
    margin-top: 24px;
    margin-bottom: 8px;
    padding: 12px 14px;
    border: 1px solid ${colors.greyLight};
    border-radius: 8px;
    background: ${colors.blueExtraLight};
  }

  .consent-checkbox {
    font-weight: 500;
  }
`;

const { Option } = Select;
const { TextArea } = Input;

const DynamicField: React.FC<{ field: FormField }> = ({ field }) => {
  const { t, i18n } = useTranslation();
  const langId = CONTENT_LANGUAGES.find((l) => l.code === i18n.language.slice(0, 2))?.id;
  const label = field.translations?.find((tr) => tr.languageId === langId)?.label || field.label;
  let control: React.ReactNode;
  switch (field.type) {
    case 'email':
      control = <Input type="email" placeholder={field.placeholder ?? undefined} />;
      break;
    case 'phone':
      control = <Input type="tel" placeholder={field.placeholder ?? undefined} />;
      break;
    case 'number':
      control = <Input type="number" placeholder={field.placeholder ?? undefined} />;
      break;
    case 'date':
      // Same typed mask as the birthdate field: digits only, slashes appear
      // by themselves — a calendar picker is unusable on mobile keyboards.
      control = (
        <Input
          inputMode="numeric"
          maxLength={10}
          placeholder={field.placeholder ?? t('recruitment:PUBLIC.BIRTHDATE_PLACEHOLDER')}
        />
      );
      break;
    case 'textarea':
      control = <TextArea rows={3} placeholder={field.placeholder ?? undefined} />;
      break;
    case 'dropdown':
    case 'multiselect':
      control = (
        <Select
          mode={field.type === 'multiselect' ? 'multiple' : undefined}
          placeholder={field.placeholder ?? undefined}
          allowClear
        >
          {(field.options ?? []).map((o) => (
            <Option key={o.id} value={o.value}>
              {o.label}
            </Option>
          ))}
        </Select>
      );
      break;
    case 'checkbox':
      return (
        <ConsentItem
          name={field.id}
          valuePropName="checked"
          extra={field.helpText ?? undefined}
          rules={
            field.isRequired
              ? [
                  {
                    validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error(t('FORMS.FIELD_REQUIRED')))),
                  },
                ]
              : undefined
          }
        >
          <Checkbox className="consent-checkbox">{label}</Checkbox>
        </ConsentItem>
      );
    default:
      control = <Input placeholder={field.placeholder ?? undefined} />;
      break;
  }
  const dateRules =
    field.type === 'date'
      ? [
          {
            validator: (_: unknown, v: string | undefined) => {
              if (!v) {
                return field.isRequired ? Promise.reject(new Error(t('FORMS.FIELD_REQUIRED'))) : Promise.resolve();
              }
              return isCompleteMaskedDate(v)
                ? Promise.resolve()
                : Promise.reject(new Error(t('recruitment:PUBLIC.BIRTHDATE_INVALID')));
            },
          },
        ]
      : undefined;

  return (
    <Form.Item
      name={field.id}
      label={label}
      required={field.isRequired}
      normalize={field.type === 'date' ? formatDateMaskInput : undefined}
      rules={dateRules ?? (field.isRequired ? [{ required: true, message: t('FORMS.FIELD_REQUIRED') }] : undefined)}
      extra={field.helpText ?? undefined}
    >
      {control}
    </Form.Item>
  );
};

export default DynamicField;
