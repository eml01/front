import React from 'react';
import { Checkbox, Form } from 'antd';
import { useTranslation } from 'react-i18next';

export const PrintAttributesField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'showAttributes'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.print-attributes')}</Checkbox>
    </Form.Item>
  );
};
