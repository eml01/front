import React, { FC } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Radio } from 'antd';

type ChartTypeRadioProps = {
  className?: string;
  value: 'line' | 'bar';
  onChange: (value: 'line' | 'bar') => void;
};

const ChartTypeRadio: FC<ChartTypeRadioProps> = ({ value, onChange, className }) => {
  return (
    <Radio.Group
      className={className}
      value={value}
      defaultValue={'line'}
      onChange={(e) => onChange(e.target.value)}
      size={'small'}
      buttonStyle={'solid'}
    >
      <Radio.Button value={'line'}>
        <Icon icon={['fas', 'chart-line']} size={'sm'} style={{ marginRight: '5px' }} />
        Line
      </Radio.Button>
      <Radio.Button value={'bar'}>
        <Icon icon={['fas', 'chart-column']} size={'sm'} style={{ marginRight: '5px' }} />
        Bar
      </Radio.Button>
    </Radio.Group>
  );
};

const ChartTypeRadioStyled = styled(ChartTypeRadio)`
  margin-bottom: 15px;
  padding: 5px 7px;
  background-color: white;
  border-radius: 8px;
  border: 1px solid ${colors.greyLight};
  display: flex;
  width: fit-content;
  gap: 6px;

  .ant-radio-button-wrapper {
    border: none !important;
    border-radius: 6px;

    &:before {
      display: none;
    }

    &.ant-radio-button-wrapper-checked {
      background: ${colors.green} !important;
    }
  }
`;

export default ChartTypeRadioStyled;
