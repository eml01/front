import React from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Select } from 'antd';

type SmartAnalyticsSelectProps<T> = {
  className?: string;
  value: T;
  onChange: (value: T) => void;
  options: {
    label: React.ReactNode;
    value: string;
  }[];
};

const SmartAnalyticsSelect = <T extends string>({
  value,
  onChange,
  options,
  className,
}: SmartAnalyticsSelectProps<T>) => {
  return (
    <Select
      value={value}
      options={options}
      className={className}
      dropdownMatchSelectWidth={false}
      onChange={(value) => onChange(value)}
      getPopupContainer={trigger => trigger}
      suffixIcon={<Icon icon={['fas', 'chevron-down']} />}
    />
  );
};

export const SmartAnalyticsSelectStyled = styled(SmartAnalyticsSelect)`
  .ant-select-selection-item {
    line-height: 34px !important;
  }
  
  .ant-select-selector {
    background-color: white !important;
    border-radius: 8px !important;
    border: 1px solid ${colors.greyLight} !important;
    height: 100% !important;
  }
  
  .ant-select-dropdown {
    border-radius: 8px;
    padding: 5px;

    .ant-select-item-option {
      border-radius: 4px;
      margin-bottom: 5px;

      &:last-of-type {
        margin-bottom: 0;
      }
    }

    .ant-select-item-option-selected {
      color: ${colors.green};
      background: ${colors.greenLight};
    }
  }
` as typeof SmartAnalyticsSelect;
