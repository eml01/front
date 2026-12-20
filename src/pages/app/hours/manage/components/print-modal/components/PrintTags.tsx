import React from 'react';
import { Checkbox, Form } from 'antd';
import { useTranslation } from 'react-i18next';

export const PrintTags = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'showTags'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.print-tags')}</Checkbox>
    </Form.Item>
  );
};
