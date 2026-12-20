import React from 'react';
import { Checkbox, Form } from 'antd';
import { useTranslation } from 'react-i18next';

export const PrintNotPublishedField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'includeUnpublished'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.include-unpublished')}</Checkbox>
    </Form.Item>
  );
};
