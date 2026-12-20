import React from 'react';
import { Checkbox, Form } from 'antd';
import { useTranslation } from 'react-i18next';

export const PrintComments = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'showComments'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.print-comments')}</Checkbox>
    </Form.Item>
  );
};
