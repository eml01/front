import rc from '@/pages/app/team/recruitment/styles/tokens';
import React from 'react';
import styled from 'styled-components';

type Props = {
  children: React.ReactNode;
  icon?: React.ReactNode;
  dot?: string;
  muted?: boolean;
  /** 'accent' is the design's green pill, used for automatic behaviours. */
  tone?: 'neutral' | 'accent';
  className?: string;
};

const Chip: React.FC<Props> = ({ children, icon, dot, muted, tone, className }) => (
  <span className={`${className || ''}${muted ? ' muted' : ''}${tone === 'accent' ? ' accent' : ''}`}>
    {dot && <span className="dot" style={{ background: dot }} />}
    {icon}
    {children}
  </span>
);

// A neutral pill, per the Recrutement design: filled grey-100, no border.
const ChipStyled = styled(Chip)`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: none;
  border-radius: ${rc.radiusPill}px;
  padding: 4px 9px;
  font-size: 11px;
  font-weight: 600;
  line-height: 13px;
  color: ${rc.textMuted};
  background: ${rc.canvas};
  white-space: nowrap;

  &.muted {
    color: ${rc.textFaint};
  }

  &.accent {
    background: ${rc.tint};
    color: ${rc.teal};
  }

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex: 0 0 auto;
  }
`;

export default ChipStyled;
