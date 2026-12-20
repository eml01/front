import React from 'react';
import { Checkbox, Form } from 'antd';
import { useTranslation } from 'react-i18next';

export const MergeSectionsField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'mergeSections'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.merge-sections')}</Checkbox>
    </Form.Item>
  );
};
