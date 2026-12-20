import { Checkbox, Form } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';

export const PrintTasksField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'showTasks'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.print-tasks')}</Checkbox>
    </Form.Item>
  );
};
