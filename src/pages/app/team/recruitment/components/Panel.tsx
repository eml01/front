import rc from '@/pages/app/team/recruitment/styles/tokens';
import React from 'react';
import styled, { css } from 'styled-components';

type Props = {
  children: React.ReactNode;
  padding?: number | string;
  className?: string;
  style?: React.CSSProperties;
};

const Panel: React.FC<Props> = ({ children, padding, className, style }) => (
  <PanelRoot $padding={padding} className={className} style={style}>
    {children}
  </PanelRoot>
);

const PanelRoot = styled.div<{ $padding?: number | string }>`
  background: ${rc.surface};
  border: 1px solid ${rc.line};
  border-radius: ${rc.radiusLg}px;
  overflow: hidden;
  ${({ $padding }) =>
    $padding !== undefined &&
    css`
      padding: ${typeof $padding === 'number' ? `${$padding}px` : $padding};
    `}
`;

export default Panel;
