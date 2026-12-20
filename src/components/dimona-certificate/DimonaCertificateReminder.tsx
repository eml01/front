import colors from '@/styles/colors';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClock } from '@fortawesome/free-regular-svg-icons';
import { faCircleCheck, faCircleExclamation, faXmark } from '@fortawesome/free-solid-svg-icons';
import { DimonaCertificatePrompt } from '@/types/dimona-certificate.model';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

/** Below which point the reminder stops being a note and starts counting days. */
const URGENT_DAYS = 14;

/**
 * One tone, red, for every state of the campaign. The escalation this strip
 * started with (grey, then orange, then red) made sense with months on the
 * clock; with weeks left, a declaration that stops is a red matter from the
 * first day. The icon and the wording still carry the nuance.
 */
const Strip = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 20px;
  margin-bottom: 12px;
  font-family: Poppins, sans-serif;
  color: ${colors.blue};
  background: ${colors.redLight};
  border: 1px solid ${colors.red};

  > svg {
    font-size: 13px;
    flex: 0 0 auto;
    color: ${colors.redDark};
  }

  .message {
    flex: 1 1 200px;
    min-width: 0;
    font: 400 13px/1.45 Poppins, sans-serif;
  }

  .cta {
    font: 600 13px/1.4 Poppins, sans-serif;
    cursor: pointer;
    white-space: nowrap;

    &:hover {
      text-decoration: underline;
    }
  }

  .dismiss {
    border: none;
    background: transparent;
    font-size: 13px;
    opacity: 0.6;
    cursor: pointer;
    color: ${colors.blue};
  }
`;

interface Props {
  prompt: DimonaCertificatePrompt;
  onOpen: () => void;
  onDismiss: () => void;
}

const DimonaCertificateReminder: React.FC<Props> = ({ prompt, onOpen, onDismiss }) => {
  const { t } = useTranslation();
  const urgent = prompt.daysLeft < URGENT_DAYS;
  const deadline = new Date(prompt.deadline).toLocaleDateString(prompt.locale || 'fr');

  const message = prompt.overdue
    ? t('DIMONA_CERTIFICATE.REMINDER.OVERDUE')
    : prompt.resume
    ? t('DIMONA_CERTIFICATE.REMINDER.PENDING_ID')
    : urgent
    ? t('DIMONA_CERTIFICATE.REMINDER.URGENT', { count: prompt.daysLeft })
    : t('DIMONA_CERTIFICATE.REMINDER.NEUTRAL', { date: deadline });

  const cta = prompt.resume
    ? t('DIMONA_CERTIFICATE.REMINDER.CTA_PASTE')
    : prompt.overdue || urgent
    ? t('DIMONA_CERTIFICATE.REMINDER.CTA_RESUME')
    : t('DIMONA_CERTIFICATE.REMINDER.CTA_SEE');

  return (
    <Strip>
      <FontAwesomeIcon icon={prompt.overdue ? faCircleExclamation : prompt.resume ? faCircleCheck : faClock} />
      <div className="message">{message}</div>
      <div className="cta" role="button" tabIndex={0} onClick={onOpen} onKeyPress={onOpen}>
        {cta}
      </div>
      {/* Past the deadline the reminder is not dismissable: there is nothing left to postpone. */}
      {!prompt.overdue && (
        <button type="button" className="dismiss" onClick={onDismiss} aria-label={t('DIMONA_CERTIFICATE.ACTIONS.LATER')}>
          <FontAwesomeIcon icon={faXmark} />
        </button>
      )}
    </Strip>
  );
};

export default DimonaCertificateReminder;
