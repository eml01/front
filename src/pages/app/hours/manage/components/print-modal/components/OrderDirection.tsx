import React from 'react';
import { Form, Select } from 'antd';
import { useTranslation } from 'react-i18next';

export const OrderDirection = () => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'order_direction'} label={t('schedule.print.order-direction')}>
      <Select>
        <Select.Option value="asc">{t('schedule.print.order-direction-ascending')}</Select.Option>
        <Select.Option value="desc">{t('schedule.print.order-direction-descending')}</Select.Option>
      </Select>
    </Form.Item>
  );
};
