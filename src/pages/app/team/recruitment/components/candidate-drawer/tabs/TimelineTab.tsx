import Icon from '@/components/icon/Icon';
import { ActivityLogItem, ApplicationProfile } from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import { Timeline } from 'antd';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { toPlainText } from '@/pages/app/team/recruitment/utils';
import { TabPaneStyled } from './drawerTabShared';

export const TimelineTab: React.FC<{ app: ApplicationProfile }> = ({ app }) => {
  const { t } = useTranslation('recruitment');

  // The backend description is hardcoded English; rebuild the label from the
  // event type and metadata so it follows the UI language.
  const label = (a: ActivityLogItem): string => {
    const md = a.metadata ?? {};
    const str = (v: unknown): string => (typeof v === 'string' ? v : '');
    switch (a.type) {
      case 'application_created':
        return t('DRAWER.TIMELINE.APPLICATION_CREATED');
      case 'email_sent':
        return t('DRAWER.TIMELINE.EMAIL_SENT', { subject: str(md.subject) });
      case 'stage_change':
        return t('DRAWER.TIMELINE.STAGE_CHANGE', {
          from: str(md.fromStage) || t('DRAWER.TIMELINE.INITIAL_STAGE'),
          to: str(md.toStage),
        });
      case 'note_added':
        return t('DRAWER.TIMELINE.NOTE_ADDED', { excerpt: toPlainText(str(md.content)).slice(0, 50) });
      case 'scorecard_submitted':
        return md.recommendation
          ? t('DRAWER.TIMELINE.SCORECARD_SUBMITTED', {
              recommendation: t(`RECOMMENDATION.${str(md.recommendation).toUpperCase()}`),
            })
          : toPlainText(a.description);
      default:
        return toPlainText(a.description);
    }
  };

  return (
    <TimelineTabStyled>
      {app.activityLog.length === 0 && <div className="empty-hint">{t('DRAWER.EMPTY.TIMELINE')}</div>}
      <Timeline>
        {app.activityLog.map((a) => (
          <Timeline.Item
            key={a.id}
            dot={
              a.type === 'stage_change' ? (
                <Icon icon={['fas', 'right-left']} className="timeline-swap-icon" />
              ) : (
                <Icon icon={['fas', 'clock']} className="timeline-clock-icon" />
              )
            }
          >
            {label(a)}
            <div className="meta">{moment(a.createdAt).format('L HH:mm')}</div>
          </Timeline.Item>
        ))}
      </Timeline>
    </TimelineTabStyled>
  );
};

const TimelineTabStyled = styled(TabPaneStyled)`
  .timeline-swap-icon {
    font-size: 13px;
    color: ${colors.green};
  }

  .timeline-clock-icon {
    font-size: 13px;
    color: ${colors.grey};
  }
`;
