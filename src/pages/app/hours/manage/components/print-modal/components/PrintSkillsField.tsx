import React, { FC } from 'react';
import { Checkbox, Form } from 'antd';
import { useTranslation } from 'react-i18next';

export const PrintSkillsField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'showSkills'} valuePropName={'checked'} style={{ margin: 0 }}>
      <Checkbox>{t('schedule.print.print-skills')}</Checkbox>
    </Form.Item>
  );
};
