import colors from '@/styles/colors';
import { Button, Form, Input } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

export const PortalSectionStyled = styled.div`
  .portal-card {
    background: #fff;
    border-radius: 12px;
    padding: 20px;
    box-shadow: 0 1px 4px rgba(39, 49, 64, 0.08);
    margin-bottom: 0;

    &.mb {
      margin-bottom: 16px;
    }
  }

  .green-button:not([disabled]) {
    background: ${colors.green};
    border-color: ${colors.green};
  }

  .code-sent {
    color: ${colors.grey};
  }
`;

type RequestProps = {
  email: string;
  onEmailChange: (email: string) => void;
  onRequest: () => void;
};

export const PortalRequestStep: React.FC<RequestProps> = ({ email, onEmailChange, onRequest }) => {
  const { t } = useTranslation('recruitment');
  return (
    <PortalSectionStyled>
      <div className="portal-card">
        <Form layout="vertical">
          <Form.Item label={t('PUBLIC.EMAIL')} required>
            <Input
              type="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder={t('PUBLIC.PORTAL.EMAIL_PLACEHOLDER')}
            />
          </Form.Item>
          <Button className="green-button" type="primary" block onClick={onRequest}>
            {t('PUBLIC.PORTAL.REQUEST_ACCESS')}
          </Button>
        </Form>
      </div>
    </PortalSectionStyled>
  );
};
