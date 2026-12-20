import Icon from '@/components/icon/Icon';
import { ApplicationProfile } from '@/pages/app/team/recruitment/types';
import { INTERVIEW_CATEGORY_KEY, INTERVIEW_TYPE_KEY } from '@/pages/app/team/recruitment/constants';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { Button, Space, Tag } from 'antd';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { INTERVIEW_STATUS_COLOR, TabPaneStyled } from './drawerTabShared';

export const InterviewsTab: React.FC<{
  app: ApplicationProfile;
  readOnly?: boolean;
  downloadingDoc: boolean;
  onDownloadDoc: (id: string) => void;
  onCancel: (id: string) => void;
}> = ({ app, readOnly, downloadingDoc, onDownloadDoc, onCancel }) => {
  const { t } = useTranslation('recruitment');
  const isUpcoming = (iv: ApplicationProfile['interviews'][number]): boolean =>
    ['scheduled', 'confirmed'].includes(iv.status) && !!iv.scheduledAt && moment(iv.scheduledAt).isAfter(moment());
  return (
    <InterviewsTabStyled>
      {app.interviews.length === 0 && <div className="empty-hint">{t('DRAWER.EMPTY.INTERVIEWS')}</div>}
      {app.interviews.map((iv) => (
        <div className={`iv-card${isUpcoming(iv) ? ' upcoming' : ''}`} key={iv.id}>
          <div className="row-head">
            <b>
              {t(INTERVIEW_TYPE_KEY[iv.type])}
              {iv.category ? ` · ${t(INTERVIEW_CATEGORY_KEY[iv.category])}` : ''}
            </b>
            <Tag className="status-tag" color={INTERVIEW_STATUS_COLOR[iv.status]}>
              {t(`INTERVIEWS.STATUS.${iv.status.toUpperCase()}`)}
            </Tag>
            {iv.scheduledAt && <span className="meta-right">{moment(iv.scheduledAt).format('L HH:mm')}</span>}
          </div>
          {iv.status === 'proposed' && (iv.proposedSlots?.length ?? 0) > 0 && (
            <>
              <div className="sub-meta">{t('INTERVIEWS.AWAITING')}</div>
              {(iv.proposedSlots ?? []).map((s) => (
                <div className="grey-line" key={s.id}>
                  {moment(s.startsAt).format('L HH:mm')}
                </div>
              ))}
            </>
          )}
          {iv.location && <div className="sub-meta">{iv.location}</div>}
          {iv.videoLink && <div className="sub-meta">{iv.videoLink}</div>}
          {iv.interviewers.length > 0 && (
            <div className="sub-meta">
              {iv.interviewers
                .map((x) => x.name)
                .filter(Boolean)
                .join(', ')}
            </div>
          )}
          <div className="margin-top-4">
            <Space size={6}>
              {iv.intake?.hasSignedDocument && (
                <Button
                  size="small"
                  icon={<Icon icon={['fas', 'download']} />}
                  loading={downloadingDoc}
                  onClick={() => onDownloadDoc(iv.id)}
                >
                  {t('INTERVIEWS.SIGNED_DOCUMENT')}
                </Button>
              )}
              {!readOnly && !['cancelled', 'completed', 'no_show'].includes(iv.status) && (
                <Button size="small" danger onClick={() => onCancel(iv.id)}>
                  {t('INTERVIEWS.CANCEL')}
                </Button>
              )}
            </Space>
          </div>
        </div>
      ))}
    </InterviewsTabStyled>
  );
};

const InterviewsTabStyled = styled(TabPaneStyled)`
  .iv-card {
    border: 1px solid ${rc.line};
    border-radius: 14px;
    padding: 16px 18px;
    margin-bottom: 12px;
    background: #fff;

    /* The next interview stands out on a soft green tint, per the design. */
    &.upcoming {
      background: ${rc.tint};
      border-color: ${rc.tintStrong};
    }
  }
`;
