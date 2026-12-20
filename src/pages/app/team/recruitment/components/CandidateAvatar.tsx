import { initials } from '@/pages/app/team/recruitment/utils';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { Avatar } from 'antd';
import React from 'react';
import styled from 'styled-components';

type Props = {
  name: string;
  size?: number;
  src?: string;
};

// With a src the photo fills the disc; the initials stay as the fallback
// while it loads or if it fails.
const CandidateAvatar: React.FC<Props> = ({ name, size, src }) => (
  <StyledAvatar size={size} src={src}>
    {initials(name)}
  </StyledAvatar>
);

// Soft green tint disc with teal initials, per the Recrutement design.
const StyledAvatar = styled(Avatar)`
  background: ${rc.tint};
  color: ${rc.teal};
  font-weight: 700;
`;

export default CandidateAvatar;
