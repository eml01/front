import { getContrast } from '@/utils';
import React, { FC } from 'react';
import styled from 'styled-components';

type RemovableTagProps = {
  className?: string;
  title: React.ReactNode;
  onRemove: () => void;
  backgroundColor: string; // hex
  color?: string | null; // hex
};

const RemovableTag: FC<RemovableTagProps> = ({ className, title, backgroundColor, color, onRemove }) => {
  return (
    <div className={className} style={{ backgroundColor, color: color || getContrast(backgroundColor) }}>
      {title}
      <i onClick={() => onRemove()} className={'icon-cancel'} />
    </div>
  );
};

const RemovableTagStyled = styled(RemovableTag)`
  display: flex;
  padding: 0 3px 0 8px;
  margin-right: 5px;
  border-radius: 3px;
  font-size: 12px;

  i {
    cursor: pointer;
  }
`;

export default RemovableTagStyled;
