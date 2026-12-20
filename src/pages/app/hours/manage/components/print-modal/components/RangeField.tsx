import React, { FC } from 'react';
import { Form, Radio } from 'antd';
import { useTranslation } from 'react-i18next';

type RangeFieldProps = {
  onChange: (newValue: 'day' | 'week' | 'month') => void;
};

export const RangeField: FC<RangeFieldProps> = ({ onChange }) => {
  const { t } = useTranslation();
  return (
    <Form.Item name={'range'} className={'rangeWrapper'}>
      <Radio.Group defaultValue="week" size="large" onChange={(e) => onChange(e.target.value)}>
        <Radio.Button value="day">{t('general.day')}</Radio.Button>
        <Radio.Button value="week">{t('general.week')}</Radio.Button>
        <Radio.Button value="month">{t('general.month')}</Radio.Button>
      </Radio.Group>
    </Form.Item>
  );
};
