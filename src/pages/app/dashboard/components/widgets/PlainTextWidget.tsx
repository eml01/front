import React, { FC } from 'react';
import styled from 'styled-components';

type NumberWidgetProps = {
  value: number | string;
  color: string;
  className?: string;
  caption?: string;
};

const PlainTextWidget: FC<NumberWidgetProps> = ({ value, color, className, caption }) => {
  return (
    <div className={className} style={{ color }}>
      {value}
      {caption && <span className="caption">{caption}</span>}
    </div>
  );
};

const PlainTextWidgetStyled = styled(PlainTextWidget)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: calc(100% - 35px);
  font-size: 1.8rem;
  font-weight: bolder;

  .caption {
    font-size: 0.8rem;
    font-weight: normal;
    opacity: 0.8;
  }
`;

export default PlainTextWidgetStyled;
