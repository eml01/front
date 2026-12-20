import React, { FC } from 'react';
import { Form, InputNumber } from 'antd';
import { useTranslation } from 'react-i18next';

type NumberControlProps = {
  name: (string | number)[];
  operator: string | undefined;
  errorKey: string;
};

export const NumberControl: FC<NumberControlProps> = ({ name, operator, errorKey }) => {
  const { t } = useTranslation();
  const rules = [{ required: true, message: t(`custom-rules.errors.${errorKey}`) as string }];

  if (operator === 'between') {
    return (
      <div className="between-inputs">
        <Form.Item name={[...name, 0]} noStyle rules={rules}>
          <InputNumber style={{ width: '100%' }} placeholder={t('custom-rules.fields.range-from')} />
        </Form.Item>
        <span className="between-separator">–</span>
        <Form.Item name={[...name, 1]} noStyle rules={rules}>
          <InputNumber style={{ width: '100%' }} placeholder={t('custom-rules.fields.range-to')} />
        </Form.Item>
      </div>
    );
  }

  return (
    <Form.Item name={name} noStyle rules={rules}>
      <InputNumber style={{ width: '100%' }} placeholder={t('custom-rules.fields.value-placeholder')} />
    </Form.Item>
  );
};
