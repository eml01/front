import { Checkbox, Form } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';

export const PrintStatusField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'showUserCategories'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.print-status')}</Checkbox>
    </Form.Item>
  );
};
