import React, { FC } from 'react';
import styled from 'styled-components';
import { Alert } from 'antd';
import { useTranslation } from 'react-i18next';

type ConsultProps = {
  className?: string;
  isProcessing: boolean;
};

const Consult: FC<ConsultProps> = ({ className, isProcessing }) => {
  const { t } = useTranslation();

  if (!isProcessing) {
    return null;
  }

  return (
    <Alert
      className={className}
      message={t('DIMONA.CONSULT_PROCESSING')}
      type="info"
      showIcon
    />
  );
};

const ConsultStyled = styled(Consult)`
  margin: 0 0 20px 20px;
  width: fit-content;
  padding-right: 24px;

  color: #3279bb;
  background-color: #3279bb33;
  border-color: #3279bb;

  .ant-alert-message {
    color: #3279bb;
  }

  .ant-alert-icon svg {
    fill: #3279bb;
  }
`;

export default ConsultStyled;
