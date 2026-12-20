import React from 'react';
import { Checkbox, Form } from 'antd';
import { useTranslation } from 'react-i18next';

export const PrintHours = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'showHours'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.print-hours')}</Checkbox>
    </Form.Item>
  );
};
