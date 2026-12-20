import { Form, Select } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';

export const OrderByField = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'order_by'} label={t('schedule.print.order-by')}>
      <Select>
        <Select.Option value="skill">{t('schedule.print.order-by-skills')}</Select.Option>
        <Select.Option value="section">{t('schedule.print.order-by-section')}</Select.Option>
        <Select.Option value="userCategory">{t('schedule.print.order-by-user-status')}</Select.Option>
        <Select.Option value="firstname">{t('schedule.print.order-by-first-name')}</Select.Option>
        <Select.Option value="lastname">{t('schedule.print.order-by-last-name')}</Select.Option>
        <Select.Option value="startdate">{t('schedule.print.order-by-startdate')}</Select.Option>
      </Select>
    </Form.Item>
  );
};
