import { Button, Form, Input } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { PortalSectionStyled } from './PortalAccessSteps';

type AuthenticateProps = {
  token: string;
  onTokenChange: (token: string) => void;
  onAuthenticate: () => void;
};

export const PortalAuthenticateStep: React.FC<AuthenticateProps> = ({ token, onTokenChange, onAuthenticate }) => {
  const { t } = useTranslation('recruitment');
  return (
    <PortalSectionStyled>
      <div className="portal-card">
        <p className="code-sent">{t('PUBLIC.PORTAL.CODE_SENT')}</p>
        <Form layout="vertical">
          <Form.Item label={t('PUBLIC.PORTAL.ACCESS_CODE')} required>
            <Input value={token} onChange={(e) => onTokenChange(e.target.value)} />
          </Form.Item>
          <Button className="green-button" type="primary" block onClick={onAuthenticate}>
            {t('PUBLIC.PORTAL.AUTHENTICATE')}
          </Button>
        </Form>
      </div>
    </PortalSectionStyled>
  );
};
