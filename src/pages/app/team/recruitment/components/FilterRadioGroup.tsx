import rc from '@/pages/app/team/recruitment/styles/tokens';
import { Radio } from 'antd';
import React from 'react';
import styled from 'styled-components';
import colors from '@/styles/colors';

type Props = React.ComponentProps<typeof Radio.Group>;

const FilterRadioGroup: React.FC<Props> = (props) => (
  <Radio.Group buttonStyle="solid" optionType="button" {...props} />
);

// The design's segmented control: segments sit inside a bordered white shell and
// the chosen one fills with the nav green. Shared by every screen that offers a
// view or scope switch, so they all read the same.
const FilterRadioGroupStyled = styled(FilterRadioGroup)`
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 3px;
  border-radius: ${rc.radiusMd}px;
  background-color: ${rc.surface};
  border: 1px solid ${rc.line};

  .ant-radio-button-wrapper {
    height: auto;
    line-height: 1.2;
    padding: 7px 14px;
    border: none !important;
    border-radius: ${rc.radiusSm}px;
    background: transparent;
    color: ${rc.textMuted};
    font-size: 13px;
    font-weight: 600;
    transition: background-color 0.2s ease, color 0.2s ease;

    &::before {
      display: none;
    }

    &:hover:not(.ant-radio-button-wrapper-checked) {
      color: ${rc.text};
    }

    &.ant-radio-button-wrapper-checked {
      /* Same green as the active nav item. */
      background: linear-gradient(135deg, ${colors.green}, #00c464) !important;
      color: #fff !important;
      box-shadow: none;
    }
  }
`;

export default FilterRadioGroupStyled;
