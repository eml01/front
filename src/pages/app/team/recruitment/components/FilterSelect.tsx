import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';
import { Select } from 'antd';
import React from 'react';
import styled from 'styled-components';

type FilterSelectProps<VT extends string> = {
  className?: string;
  value?: VT;
  placeholder?: string;
  allowClear?: boolean;
  showSearch?: boolean;
  optionFilterProp?: string;
  options: { label: React.ReactNode; value: VT }[];
  onChange: (value: VT | undefined) => void;
};

function FilterSelect<VT extends string>({ onChange, ...rest }: FilterSelectProps<VT>) {
  return (
    <Select
      {...rest}
      dropdownMatchSelectWidth={false}
      getPopupContainer={(trigger) => trigger}
      suffixIcon={<Icon icon={['fas', 'chevron-down']} />}
      onChange={(value) => onChange(value as VT | undefined)}
    />
  );
}

const FilterSelectStyled = styled(FilterSelect)`
  .ant-select-selector {
    height: 36px !important;
    background-color: #fff !important;
    border-radius: 8px !important;
    border: 1px solid ${colors.greyLight} !important;
  }

  .ant-select-selection-item,
  .ant-select-selection-placeholder {
    line-height: 34px !important;
  }

  .ant-select-selection-search-input {
    height: 34px !important;
  }

  &.ant-select-focused .ant-select-selector {
    border-color: ${colors.green} !important;
    box-shadow: none !important;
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
` as typeof FilterSelect;

export default FilterSelectStyled;
