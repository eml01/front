import Icon from '@/components/icon/Icon';
import colors from '@/styles/colors';
import { Input } from 'antd';
import React from 'react';
import styled from 'styled-components';

type Props = React.ComponentProps<typeof Input>;

const SearchInput: React.FC<Props> = (props) => (
  <Input allowClear {...props} prefix={<Icon icon={['fas', 'magnifying-glass']} className="search-input-icon" />} />
);

const SearchInputStyled = styled(SearchInput)`
  height: 36px;
  border-radius: 8px;
  border: 1px solid ${colors.greyLight};
  background: #fff;
  box-shadow: none;

  &:hover,
  &.ant-input-affix-wrapper-focused {
    border-color: ${colors.green};
    box-shadow: none;
  }

  input.ant-input {
    background: transparent;
  }

  .search-input-icon {
    color: ${colors.grey};
  }
`;

export default SearchInputStyled;
