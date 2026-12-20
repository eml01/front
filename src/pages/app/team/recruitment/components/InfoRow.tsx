import colors from '@/styles/colors';
import React from 'react';
import styled from 'styled-components';

type Props = {
  label: string;
  labelWidth?: number;
  children: React.ReactNode;
  className?: string;
};

const InfoRow: React.FC<Props> = ({ label, labelWidth = 120, children, className }) => (
  <div className={className}>
    <div className="label" style={{ width: labelWidth }}>
      {label}
    </div>
    <div className="value">{children}</div>
  </div>
);

const InfoRowStyled = styled(InfoRow)`
  display: flex;
  gap: 10px;
  margin-bottom: 11px;

  .label {
    color: ${colors.grey};
  }

  .value {
    flex: 1;
  }
`;

export default InfoRowStyled;
