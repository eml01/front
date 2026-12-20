import Icon from '@/components/icon/Icon';
import { ApplicationProfile } from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { TabPaneStyled } from './drawerTabShared';

export const EmailsTab: React.FC<{ app: ApplicationProfile }> = ({ app }) => {
  const { t } = useTranslation('recruitment');
  return (
    <EmailsTabStyled>
      {app.emailHistory.length === 0 && <div className="empty-hint">{t('DRAWER.EMPTY.EMAILS')}</div>}
      {app.emailHistory.map((e) => (
        <div className="email-row" key={e.id}>
          <Icon icon={['fas', 'envelope']} className="mail-icon" />
          <div>
            <div className="bold-600">{e.subject}</div>
            <div className="meta">
              {e.sentToName} · {moment(e.sentAt).format('L HH:mm')} ·{' '}
              {t(`DRAWER.EMAIL_STATUS.${e.status.toUpperCase()}`, e.status)}
            </div>
          </div>
        </div>
      ))}
    </EmailsTabStyled>
  );
};

const EmailsTabStyled = styled(TabPaneStyled)`
  .email-row {
    display: flex;
    gap: 8px;
    margin-bottom: 10px;
  }

  .mail-icon {
    color: ${colors.grey};
    margin-top: 3px;
  }

  .bold-600 {
    font-weight: 600;
  }
`;
