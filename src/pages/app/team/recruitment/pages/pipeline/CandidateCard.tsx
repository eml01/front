import Icon from '@/components/icon/Icon';
import { CandidateAvatar, SourceTag } from '@/pages/app/team/recruitment/components';
import { INTERVIEW_CATEGORY_KEY, INTERVIEW_TYPE_KEY } from '@/pages/app/team/recruitment/constants';
import { Application } from '@/pages/app/team/recruitment/types';
import colors from '@/styles/colors';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { Tooltip } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const CandidateCard: React.FC<{
  application: Application;
  onClick: () => void;
  flash?: boolean;
  onRemove?: (application: Application) => void;
}> = ({ application, onClick, flash, onRemove }) => {
  const { t } = useTranslation('recruitment');
  const { candidateDetails: c } = application;
  const fullName = `${c.firstName} ${c.lastName}`;
  const [hover, setHover] = useState(false);
  const [pulse, setPulse] = useState(false);
  const meeting = application.interview;
  const offline = application.interviewStatus === 'offline';
  const confirmed = meeting?.status === 'confirmed';
  // A cancellation only calls for action while the candidate is still in the
  // running: once they moved on to a trial, were hired or turned down, the
  // meeting that fell through says nothing any more.
  const stageType = application.stage?.type;
  const cancelled =
    meeting?.status === 'cancelled' &&
    !application.stage?.isHired &&
    !application.stage?.isRejected &&
    stageType !== 'trial';
  const meetingColor = confirmed ? colors.green : cancelled ? colors.red : rc.orange;
  // A trial is an interview row with a category: it must never be called an
  // interview on the card.
  const isTrial = meeting?.category === 'trial';
  const wordFor = (state: string) => `PIPELINE.${isTrial ? 'TRIAL' : 'MEETING'}_${state}`;
  // eslint-disable-next-line no-nested-ternary
  const meetingHint = t(wordFor(cancelled ? 'CANCELLED' : confirmed ? 'CONFIRMED' : 'PENDING'));
  // Only a refused candidate can be taken off the board: everywhere else the
  // card still has a decision waiting on it.
  const removable = !!onRemove && !!application.stage?.isRejected;

  useEffect(() => {
    if (!flash) return undefined;
    setPulse(true);
    const timer = setTimeout(() => setPulse(false), 650);
    return () => clearTimeout(timer);
  }, [flash]);

  return (
    <div
      className={`pipeline-card${hover ? ' hover' : ''}${pulse ? ' pulse' : ''}${cancelled ? ' is-cancelled' : ''}`}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="card-head">
        <CandidateAvatar name={fullName} size={28} />
        <div className="card-identity">
          <div className="card-name">{fullName}</div>
          {application.jobTitle && <div className="card-role">{application.jobTitle}</div>}
        </div>
        <div className="card-actions">
          {/* Amber while the candidate has not picked a slot, green once they
              have: the recruiter reads the column without opening a card. */}
          {meeting && (meeting.status !== 'cancelled' || cancelled) && (
            <Tooltip title={meetingHint}>
              <span className="card-meeting" style={{ color: meetingColor }}>
                {/* eslint-disable-next-line no-nested-ternary */}
                <Icon icon={['fas', cancelled ? 'circle-xmark' : confirmed ? 'circle-check' : 'clock']} />
              </span>
            </Tooltip>
          )}
          {removable && (
            <Tooltip title={t('ARCHIVE.TOOLTIP')}>
              <button
                type="button"
                className="card-remove"
                aria-label={t('ARCHIVE.TOOLTIP')}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove?.(application);
                }}
              >
                <Icon icon={['fas', 'trash-can']} />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
      {offline ? (
        <div className="card-meeting-line" style={{ color: rc.textMuted }}>
          <Icon icon={['fas', 'calendar']} />
          <span>{t('PIPELINE.MEETING_OFFLINE')}</span>
        </div>
      ) : cancelled ? (
        <div className="card-meeting-line" style={{ color: meetingColor }}>
          <Icon icon={['fas', 'calendar']} />
          <span>{t(wordFor('CANCELLED'))}</span>
        </div>
      ) : (
        meeting?.at &&
        meeting.status !== 'cancelled' && (
          <Tooltip title={meetingHint}>
            <div className="card-meeting-line" style={{ color: meetingColor }}>
              <Icon icon={['fas', 'calendar']} />
              <span>
                {moment(meeting.at).format('DD/MM/YYYY HH:mm')}
                {isTrial
                  ? ` · ${t(INTERVIEW_CATEGORY_KEY.trial)}`
                  : meeting.type && ` · ${t(INTERVIEW_TYPE_KEY[meeting.type])}`}
              </span>
              {/* Several dates are on the table and none is picked yet. */}
              {meeting.slotCount > 1 && !confirmed && (
                <span className="card-meeting-more">{t('PIPELINE.MEETING_SLOTS', { n: meeting.slotCount - 1 })}</span>
              )}
            </div>
          </Tooltip>
        )
      )}
      <div className="card-tags">
        <SourceTag source={application.source} detail={application.sourceDetail} />
      </div>
      <div className="card-foot">
        <span className="card-age">{moment(application.appliedAt).fromNow()}</span>
        <Icon icon={['fas', 'arrow-right']} className="card-go" />
      </div>
    </div>
  );
};

export default CandidateCard;
