import React from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';

type FieldProps = {
  label: string;
  value: string | number | React.ReactNode;
  isNode?: boolean;
  className?: string;
};

const DpaeDetailSectionsField: React.FC<FieldProps> = ({ label, value, isNode, className }) => {
  const display = isNode ? value : (value === '' || value === null || value === undefined ? '-' : value);
  return (
    <div className={className}>
      <div className="label">{label}</div>
      <div className="value">{display}</div>
    </div>
  );
};

const DpaeDetailSectionsFieldStyled = styled(DpaeDetailSectionsField)`
  display: flex;
  flex-direction: column;
  gap: 2px;

  .label {
    color: ${colors.grey};
    font-size: 12px;
  }

  .value {
    display: block;
  }
`;

export default DpaeDetailSectionsFieldStyled;