import { Button, Space } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';

export const IntakeStepStyled = styled.div`
  .title {
    font-size: 20px;
    font-weight: 800;
    margin: 0 0 6px;
  }

  .subtitle {
    color: ${colors.grey};
    margin: 0 0 20px;
  }

  .pin-row {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
`;

type RequestProps = {
  onRequestPin: () => void;
  onHaveCode: () => void;
};

export const IntakeRequestStep: React.FC<RequestProps> = ({ onRequestPin, onHaveCode }) => {
  const { t } = useTranslation('recruitment');
  return (
    <IntakeStepStyled>
      <h1 className="title">{t('INTERVIEW_FORM.TITLE')}</h1>
      <p className="subtitle">{t('INTERVIEW_FORM.REQUEST_INTRO')}</p>
      <Space>
        <Button type="primary" onClick={onRequestPin}>
          {t('INTERVIEW_FORM.SEND_CODE')}
        </Button>
        <Button onClick={onHaveCode}>{t('INTERVIEW_FORM.HAVE_CODE')}</Button>
      </Space>
    </IntakeStepStyled>
  );
};
