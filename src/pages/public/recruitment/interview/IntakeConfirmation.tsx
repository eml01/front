import { CalendarEvent } from '@/pages/app/team/recruitment/types';
import { downloadIcs, googleCalendarUrl } from '@/pages/app/team/recruitment/utils/calendar';
import { Button } from 'antd';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';
import { InterviewConfirmation as InterviewConfirmationData } from '../types';
import { IntakeStepStyled } from './IntakeAccessSteps';

type Props = {
  confirmation: InterviewConfirmationData;
  calendarEvent: CalendarEvent;
  publicToken: string;
};

const IntakeConfirmation: React.FC<Props> = ({ confirmation, calendarEvent, publicToken }) => {
  const { t } = useTranslation('recruitment');
  return (
    <IntakeConfirmationStyled>
      <h1 className="title">{t('INTERVIEW_FORM.CONFIRMED_TITLE')}</h1>
      <p className="subtitle">{t('INTERVIEW_FORM.CONFIRMED_INTRO')}</p>
      <div className="confirm-row">
        <span className="confirm-label">{t('INTERVIEW_FORM.WHEN')}</span>
        <b>{moment(confirmation.scheduledAt).format('dddd LL — HH:mm')}</b>
      </div>
      {confirmation.location && (
        <div className="confirm-row">
          <span className="confirm-label">{t('PUBLIC.ADDRESS')}</span>
          <span>{confirmation.location}</span>
        </div>
      )}
      {confirmation.videoLink && (
        <div className="confirm-row">
          <span className="confirm-label">{t('INTERVIEWS.FORM.VIDEO_LINK')}</span>
          <a href={confirmation.videoLink} target="_blank" rel="noreferrer">
            {confirmation.videoLink}
          </a>
        </div>
      )}
      <div className="calendar-actions">
        <Button href={googleCalendarUrl(calendarEvent)} target="_blank">
          {t('INTERVIEW_FORM.ADD_GOOGLE')}
        </Button>
        <Button onClick={() => downloadIcs(calendarEvent, publicToken)}>{t('INTERVIEW_FORM.ADD_ICS')}</Button>
      </div>
    </IntakeConfirmationStyled>
  );
};

const IntakeConfirmationStyled = styled(IntakeStepStyled)`
  .confirm-row {
    display: flex;
    gap: 10px;
    margin-bottom: 6px;
  }

  .confirm-label {
    flex: 0 0 auto;
    width: 110px;
    color: ${colors.grey};
  }

  .calendar-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 20px;
  }
`;

export default IntakeConfirmation;
