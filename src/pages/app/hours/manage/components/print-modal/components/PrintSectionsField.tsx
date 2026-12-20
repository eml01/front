import React from 'react';
import { Checkbox, Form } from 'antd';
import { useTranslation } from 'react-i18next';

export const PrintSectionsField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'showSections'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.print-sections')}</Checkbox>
    </Form.Item>
  );
};
