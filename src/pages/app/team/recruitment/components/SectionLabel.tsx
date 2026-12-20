import colors from '@/styles/colors';
import React from 'react';
import styled from 'styled-components';

type Props = {
  children: React.ReactNode;
  style?: React.CSSProperties;
};

const SectionLabel: React.FC<Props> = ({ children, style }) => <LabelText style={style}>{children}</LabelText>;

const LabelText = styled.span`
  font-size: 11px;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: ${colors.grey};
  font-weight: 700;
`;

export default SectionLabel;
