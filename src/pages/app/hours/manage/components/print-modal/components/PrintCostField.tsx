import { Checkbox, Form } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';

export const PrintCostField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'costs'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.print-cost')}</Checkbox>
    </Form.Item>
  );
};
