import React, { FC } from 'react';
import { Moment } from 'moment';
import { DatePicker, Form } from 'antd';
import { useTranslation } from 'react-i18next';
import { PickerType } from '../../../redux/store';

type RangePickerFieldProps = {
  range: PickerType;
  onChange: (newValues: [Moment, Moment]) => void;
};

export const RangePickerField: FC<RangePickerFieldProps> = ({ range, onChange }) => {
  const { t } = useTranslation();

  return (
    <Form.Item name={'date_range'} label={t('schedule.print.date-range')}>
      <DatePicker.RangePicker
        allowClear={false}
        onChange={(values) => {
          if (values?.[0] && values[1]) {
            onChange([values[0], values[1]]);
          }
        }}
        picker={range === 'month' ? 'month' : range === 'week' ? 'week' : 'date'}
        format={range === 'month' ? 'MMMM YYYY' : range === 'week' ? 'D MMMM' : 'ddd DD MMM'}
      />
    </Form.Item>
  );
};
