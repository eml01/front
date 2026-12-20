import rc from '@/pages/app/team/recruitment/styles/tokens';
import { stageSolid, stageTint } from '@/pages/app/team/recruitment/styles/tint';
import React from 'react';
import styled from 'styled-components';
import type { StageType } from '@/pages/app/team/recruitment/types';

type Props = {
  name: string;
  color?: string;
  type?: StageType | null;
  className?: string;
};

// A pill washed in the stage's own hue, per the design, rather than a neutral
// chip with a coloured dot: the colour is the fastest read in a dense table.
// The trial stage is filled instead of washed: among a column of pale chips it
// is the one that means someone is coming in to work.
const StageTag: React.FC<Props> = ({ name, color, type, className }) => {
  const { bg, fg } = type === 'trial' ? stageSolid(color) : stageTint(color);
  return (
    <span className={className} style={{ background: bg, color: fg }}>
      {name}
    </span>
  );
};

const StageTagStyled = styled(StageTag)`
  display: inline-flex;
  align-items: center;
  border-radius: ${rc.radiusPill}px;
  padding: 4px 9px;
  font-size: 11px;
  font-weight: 600;
  line-height: 13px;
  white-space: nowrap;
`;

export default StageTagStyled;
