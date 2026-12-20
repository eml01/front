import React, { FC } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import moment, { Moment } from 'moment';
import { DatePicker } from 'antd';
import { DateLevel } from '../types';
import { useTranslation } from 'react-i18next';

type SmartAnalyticsDateRangePickerProps = {
  picker: DateLevel;
  range: [Moment, Moment];
  onChange: (values: [Moment, Moment]) => void;
  className?: string;
};

const SmartAnalyticsDateRangePicker: FC<SmartAnalyticsDateRangePickerProps> = ({
  picker,
  range,
  onChange,
  className,
}) => {
  const { t } = useTranslation();
  const formatByPicker: { [key in DateLevel]: string } = {
    date: 'D MMM, YYYY',
    week: 'D MMM, YYYY',
    month: 'MMM YYYY',
    year: 'YYYY',
  };
  const ranges: { [key: string]: [Moment, Moment] } = {
    [t('GLOBAL.TODAY')]: [moment(), moment()],
    [t('GLOBAL.YESTERDAY')]: [moment().startOf('day').subtract(1, 'day'), moment().endOf('day').subtract(1, 'days')],
    [t('GLOBAL.THIS_WEEK')]: [moment().startOf('week'), moment().endOf('week')],
    [t('GLOBAL.LAST_WEEK')]: [moment().startOf('week').subtract(1, 'week'), moment().endOf('week').subtract(1, 'week')],
    [t('GLOBAL.THIS_MONTH')]: [moment().startOf('month'), moment().endOf('month')],
    [t('GLOBAL.LAST_MONTH')]: [
      moment().startOf('month').subtract(1, 'month'),
      moment().startOf('month').subtract(1, 'month').endOf('month'),
    ],
    [t('GLOBAL.THIS_YEAR')]: [moment().startOf('year'), moment().endOf('year')],
    [t('GLOBAL.LAST_YEAR')]: [moment().startOf('year').subtract(1, 'year'), moment().endOf('year').subtract(1, 'year')],
    [t('GLOBAL.LAST_12_MONTHS')]: [moment().subtract(12, 'months').startOf('month'), moment().endOf('month')],
  };

  return (
    <DatePicker.RangePicker
      className={className}
      picker={picker}
      suffixIcon={null}
      separator={'-'}
      allowClear={false}
      value={range}
      onChange={(dates: any) => onChange(dates)}
      dropdownClassName={'dropdown-wrapper'}
      getPopupContainer={(trigger) => trigger}
      format={formatByPicker[picker] || 'LL'}
      ranges={ranges}
      placement={'bottomLeft'}
    />
  );
};

export const SmartAnalyticsDateRangePickerStyled = styled(SmartAnalyticsDateRangePicker)`
  background-color: white;
  border-radius: 8px;
  border: 1px solid ${colors.greyLight} !important;
  box-shadow: none;

  input {
    text-align: center;
  }

  .ant-picker-active-bar {
    background: ${colors.green};
  }

  .ant-picker-range-arrow {
    display: none;
  }

  .ant-picker-week-panel-row-selected,
  .ant-picker-week-panel-row-selected .ant-picker-cell,
  .ant-picker-week-panel-row-selected .ant-picker-cell-week,
  .ant-picker-cell-range-start .ant-picker-cell-inner,
  .ant-picker-cell-range-end .ant-picker-cell-inner {
    background: ${colors.green};
  }

  .ant-picker-cell-in-range::before,
  .ant-picker-cell-range-start::before,
  .ant-picker-cell-range-end::before {
    background: ${colors.greenLight} !important;
  }

  .ant-picker-ranges .ant-tag {
    background: ${colors.greenLight};
    color: ${colors.green};
    font-size: 12px;
    border: none;
    padding: 5px 10px;
    margin: 10px 5px;
  }
`;
