import React from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { Radio } from 'antd';
import { CheckboxOptionType } from 'antd/lib/checkbox/Group';

type SmartAnalyticsRadioProps<T> = {
  className?: string;
  value: T;
  onChange: (value: T) => void;
  options: CheckboxOptionType[];
};

const SmartAnalyticsRadio = <T extends string>({
  value,
  options,
  onChange,
  className,
}: SmartAnalyticsRadioProps<T>) => {
  return (
    <Radio.Group
      value={value}
      size={'small'}
      options={options}
      className={className}
      buttonStyle={'solid'}
      optionType={'button'}
      onChange={(e) => onChange(e.target.value as T)}
    />
  );
};

export const SmartAnalyticsRadioStyled = styled(SmartAnalyticsRadio)`
  display: flex;
  width: fit-content;
  gap: 4px;
  padding: 4px 6px;
  border-radius: 10px;
  background-color: #F3F4F6;
  border: 1px solid #E5E7EB;
  max-width: 800px;
  overflow: auto;

  .ant-radio-button-wrapper {
    border: none !important;
    border-radius: 8px;
    min-width: fit-content;
    background: transparent;
    color: #6B7280;
    font-size: 13px;
    transition: all 0.2s ease;

    &:before {
      display: none;
    }

    &:hover {
      color: ${colors.green};
    }

    &.ant-radio-button-wrapper-checked {
      background: ${colors.green} !important;
      color: white !important;
      box-shadow: 0 1px 4px rgba(0, 166, 81, 0.3);
    }
  }
` as typeof SmartAnalyticsRadio;
