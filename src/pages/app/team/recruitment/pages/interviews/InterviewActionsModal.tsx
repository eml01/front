import Icon from '@/components/icon/Icon';
import { CalendarEvent, Interview, InterviewStatus, InterviewType } from '@/pages/app/team/recruitment/types';
import { useCancelInterview, useDeleteInterview, useRescheduleInterview } from '@/pages/app/team/recruitment/hooks/useInterviews';
import colors from '@/styles/colors';
import { downloadIcs, googleCalendarUrl, outlookCalendarUrl } from '@/pages/app/team/recruitment/utils/calendar';
import { Button, DatePicker, Divider, Dropdown, Input, Menu, Modal, message } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { INTERVIEW_CATEGORY_KEY } from '@/pages/app/team/recruitment/constants';
import { apiErrorMessage, copyText } from '@/pages/app/team/recruitment/utils';
import CandidateAvatar from '@/pages/app/team/recruitment/components/CandidateAvatar';

const CLOSED_STATUSES = ['cancelled', 'completed', 'no_show'];

const TYPE_ICON: Partial<Record<InterviewType, React.ReactNode>> = {
  phone: <Icon icon={['fas', 'phone']} />,
  video: <Icon icon={['fas', 'video']} />,
  on_site: <Icon icon={['fas', 'location-dot']} />,
};

const STATUS_BADGE: Record<InterviewStatus, { bg: string; color: string }> = {
  proposed: { bg: colors.orangeLight, color: colors.orange },
  rescheduled: { bg: colors.orangeLight, color: colors.orange },
  confirmed: { bg: colors.greenLight, color: colors.green },
  scheduled: { bg: colors.greenLight, color: colors.green },
  completed: { bg: colors.greyLight, color: colors.grey },
  cancelled: { bg: colors.redLight, color: colors.red },
  no_show: { bg: colors.redLight, color: colors.red },
};

const datePickerProps = {
  showTime: { minuteStep: 15, format: 'HH:mm' },
  format: 'DD/MM/YYYY HH:mm',
  disabledDate: (current: moment.Moment) => !!current && current < moment().startOf('day'),
};

type Props = {
  interview: Interview | null;
  visible: boolean;
  onClose: () => void;
  onViewCandidate: () => void;
};

const InterviewActionsModal: React.FC<Props> = ({ interview, visible, onClose, onViewCandidate }) => {
  const { t } = useTranslation('recruitment');
  const reschedule = useRescheduleInterview();
  const cancel = useCancelInterview();
  const deleteForever = useDeleteInterview();
  const [newTime, setNewTime] = useState<moment.Moment | null>(null);
  const [reason, setReason] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);

  useEffect(() => {
    if (visible && interview) {
      setNewTime(interview.scheduledAt ? moment(interview.scheduledAt) : null);
      setReason('');
      setCancelOpen(false);
    }
  }, [visible, interview]);

  if (!interview) return null;

  const isProposed = interview.status === 'proposed';
  const isCancelled = interview.status === 'cancelled';
  const isClosed = CLOSED_STATUSES.includes(interview.status);
  const original =
    interview.scheduledAt && moment(interview.scheduledAt).isValid() ? moment(interview.scheduledAt) : null;
  const rescheduleChanged = !!newTime && (!original || !newTime.isSame(original));

  const onError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));

  const doReschedule = () => {
    if (!newTime) {
      message.error(t('COMMON.REQUIRED_FIELDS'));
      return;
    }
    reschedule.mutate(
      { id: interview.id, scheduledAt: newTime.clone().utc().format('YYYY-MM-DDTHH:mm:ss') },
      {
        onSuccess: (res) => {
          message.success(res.emailSent ? t('INTERVIEWS.RESCHEDULED_EMAILED') : t('INTERVIEWS.RESCHEDULED'));
          onClose();
        },
        onError,
      },
    );
  };

  const doCancel = () => {
    cancel.mutate(
      { id: interview.id, reason: reason.trim() },
      {
        onSuccess: () => {
          message.success(t('INTERVIEWS.CANCELLED'));
          setCancelOpen(false);
          onClose();
        },
        onError,
      },
    );
  };

  const calendarEvent = (): CalendarEvent => {
    const start = moment(interview.scheduledAt);
    return {
      title: t('INTERVIEWS.CALENDAR_TITLE', { candidate: interview.candidateName }),
      start,
      end: start.clone().add(interview.durationMinutes, 'minutes'),
      location: interview.location || interview.videoLink || undefined,
      description: [t(`INTERVIEWS.TYPE.${interview.type.toUpperCase()}`), interview.jobTitle, interview.videoLink]
        .filter(Boolean)
        .join(' — '),
    };
  };

  const calendarMenu = (
    <Menu
      onClick={({ key }) => {
        const e = calendarEvent();
        if (key === 'google') window.open(googleCalendarUrl(e), '_blank', 'noopener');
        else if (key === 'outlook') window.open(outlookCalendarUrl(e), '_blank', 'noopener');
        else if (key === 'ics') downloadIcs(e, interview.id);
      }}
    >
      <Menu.Item key="google">{t('INTERVIEWS.CAL_GOOGLE')}</Menu.Item>
      <Menu.Item key="outlook">{t('INTERVIEWS.CAL_OUTLOOK')}</Menu.Item>
      <Menu.Item key="ics">{t('INTERVIEWS.CAL_ICS')}</Menu.Item>
    </Menu>
  );

  const badge = STATUS_BADGE[interview.status] ?? { bg: colors.greyLight, color: colors.grey };
  const slot = (m: moment.Moment, minutes: number) =>
    m.isValid() ? (
      <div className="slot">
        <Icon icon={['fas', 'calendar']} />
        <div>
          <div className="slot-date">{m.format('dddd LL')}</div>
          <div className="slot-time">
            {m.format('LT')} · {t('INTERVIEWS.DURATION_MIN', { n: minutes })}
          </div>
        </div>
      </div>
    ) : null;

  return (
    <ModalStyled
      visible={visible}
      onCancel={onClose}
      width={600}
      destroyOnClose
      title={
        <div className="modal-header">
          <CandidateAvatar name={interview.candidateName} />
          <div>
            <div className="header-name">
              {interview.candidateName}
              <span className="status-chip" style={{ background: badge.bg, color: badge.color }}>
                {t(`INTERVIEWS.STATUS.${interview.status.toUpperCase()}`, interview.status)}
              </span>
            </div>
            <div className="header-sub">
              {[
                interview.category
                  ? t(INTERVIEW_CATEGORY_KEY[interview.category])
                  : t(`INTERVIEWS.TYPE.${interview.type.toUpperCase()}`),
                interview.jobTitle,
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>
        </div>
      }
      footer={
        <div className="modal-footer-row">
          <div className="footer-left">
            {!isClosed && (
              <Button
                danger
                icon={<Icon icon={['fas', 'trash-can']} />}
                title={t('INTERVIEWS.CANCEL')}
                onClick={() => setCancelOpen(true)}
              />
            )}
            {!isProposed && !isCancelled && original && (
              <Dropdown overlay={calendarMenu} trigger={['click']}>
                <Button icon={<Icon icon={['fas', 'calendar']} />}>{t('INTERVIEWS.ADD_SHORT')}</Button>
              </Dropdown>
            )}
          </div>
          <div className="footer-right">
            <Button icon={<Icon icon={['far', 'user']} />} onClick={onViewCandidate}>
              {t('INTERVIEWS.VIEW_SHORT')}
            </Button>
            {isCancelled ? (
              <Button
                danger
                type="primary"
                icon={<Icon icon={['fas', 'trash-can']} />}
                loading={deleteForever.isLoading}
                onClick={() =>
                  Modal.confirm({
                    title: t('INTERVIEWS.DELETE_FOREVER'),
                    content: t('INTERVIEWS.DELETE_FOREVER_CONFIRM'),
                    okText: t('INTERVIEWS.DELETE_FOREVER'),
                    okButtonProps: { danger: true },
                    cancelText: t('COMMON.CANCEL'),
                    zIndex: 1200,
                    onOk: () =>
                      deleteForever.mutateAsync(interview.id).then(
                        () => {
                          message.success(t('INTERVIEWS.DELETED_OK'));
                          onClose();
                        },
                        (e) => message.error(apiErrorMessage(e, t('COMMON.DELETE_ERROR'))),
                      ),
                  })
                }
              >
                {t('INTERVIEWS.DELETE_FOREVER')}
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      {(original ?? (interview.proposedSlots?.[0] ? moment(interview.proposedSlots[0].startsAt) : null)) && (
        <div className="hero-band">
          <div>
            <div className="hero-overline">{t('INTERVIEWS.DATE_TIME')}</div>
            <div className="hero-day">
              {(original ?? moment(interview.proposedSlots![0].startsAt)).format('dddd D MMMM')}
            </div>
            <div className="hero-time">
              {(original ?? moment(interview.proposedSlots![0].startsAt)).format('HH:mm')}
              {' → '}
              {(original ?? moment(interview.proposedSlots![0].startsAt))
                .clone()
                .add(interview.durationMinutes, 'minutes')
                .format('HH:mm')}
              {' · '}
              {t('INTERVIEWS.DURATION_MIN', { n: interview.durationMinutes })}
              {' · '}
              {t(`INTERVIEWS.TYPE.${interview.type.toUpperCase()}`)}
            </div>
          </div>
          {interview.type === 'on_site' && interview.location && (
            <Button
              className="hero-action"
              ghost
              icon={<Icon icon={['fas', 'location-dot']} />}
              onClick={() =>
                window.open(
                  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(interview.location ?? '')}`,
                  '_blank',
                  'noopener',
                )
              }
            >
              {t('INTERVIEWS.DIRECTIONS')}
            </Button>
          )}
          {interview.type === 'video' && interview.videoLink && (
            <Button
              className="hero-action"
              ghost
              icon={<Icon icon={['fas', 'video']} />}
              onClick={() => window.open(interview.videoLink ?? '', '_blank', 'noopener')}
            >
              {t('INTERVIEWS.JOIN')}
            </Button>
          )}
        </div>
      )}

      {isProposed && (
        <div className="pending-banner">
          <Icon icon={['fas', 'clock']} /> {t('INTERVIEWS.NOT_CONFIRMED_BANNER')}
        </div>
      )}

      {interview.location && (
        <div className="location-card">
          <Icon icon={['fas', 'location-dot']} className="location-icon" />
          <div className="location-text">
            <div className="location-label">{t('INTERVIEWS.FORM.LOCATION')}</div>
            <div className="location-value">{interview.location}</div>
          </div>
          <span
            className="copy-link"
            role="button"
            tabIndex={0}
            onClick={async () => {
              const ok = await copyText(interview.location ?? '');
              ok ? message.success(t('COMMON.COPIED')) : message.error(t('COMMON.COPY_FAILED'));
            }}
            onKeyDown={() => undefined}
          >
            {t('COMMON.COPY')}
          </span>
        </div>
      )}

      <div className="grid-heading">{t('DRAWER.DETAILS_TITLE')}</div>
      <div className="details-rows">
        <div className="details-row">
          <span className="row-label">{t('CANDIDATES.COL_JOB')}</span>
          <span className="row-value">{interview.jobTitle || '—'}</span>
        </div>
        {interview.category && (
          <div className="details-row">
            <span className="row-label">{t('INTERVIEWS.FORM.CATEGORY')}</span>
            <span className="row-value">{t(INTERVIEW_CATEGORY_KEY[interview.category])}</span>
          </div>
        )}
        <div className="details-row">
          <span className="row-label">{t('INTERVIEWS.FORM.TYPE')}</span>
          <span className="row-value">
            {t(`INTERVIEWS.TYPE.${interview.type.toUpperCase()}`)} ·{' '}
            {t('INTERVIEWS.DURATION_MIN', { n: interview.durationMinutes })}
          </span>
        </div>
        {interview.videoLink && (
          <div className="details-row">
            <span className="row-label">{t('INTERVIEWS.FORM.VIDEO_LINK')}</span>
            <span className="row-value">
              <a href={interview.videoLink} target="_blank" rel="noreferrer">
                {interview.videoLink}
              </a>
            </span>
          </div>
        )}
      </div>

      {isProposed ? (
        <>
          <div className="grid-heading">{t('INTERVIEWS.PROPOSED_TIMES')}</div>
          {(interview.proposedSlots ?? []).map((s) => (
            <React.Fragment key={s.id}>
              {slot(moment(s.startsAt), s.durationMinutes ?? interview.durationMinutes)}
            </React.Fragment>
          ))}
        </>
      ) : (
        original && (
          <>
            <div className="grid-heading">{t('INTERVIEWS.FORM.SCHEDULED_AT')}</div>
            {slot(original, interview.durationMinutes)}
          </>
        )
      )}

      {!isProposed && !isClosed && original && (
        <>
          <Divider className="section-divider" orientation="left">
            {t('INTERVIEWS.RESCHEDULE')}
          </Divider>
          <div className="reschedule-row">
            <div className="full-width-picker">
              <DatePicker value={newTime} onChange={setNewTime} {...datePickerProps} />
            </div>
            <Button type="primary" loading={reschedule.isLoading} disabled={!rescheduleChanged} onClick={doReschedule}>
              {t('INTERVIEWS.RESCHEDULE')}
            </Button>
          </div>
        </>
      )}

      <Modal
        visible={cancelOpen}
        title={t('INTERVIEWS.CANCEL')}
        okText={t('INTERVIEWS.CANCEL')}
        okButtonProps={{ danger: true }}
        confirmLoading={cancel.isLoading}
        cancelText={t('COMMON.CANCEL')}
        onOk={doCancel}
        onCancel={() => setCancelOpen(false)}
        destroyOnClose
      >
        <p style={{ color: '#51657a', fontSize: 13, marginBottom: 10 }}>{t('INTERVIEWS.CANCEL_NOTICE')}</p>
        <Input.TextArea
          style={{ marginBottom: 10 }}
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t('INTERVIEWS.CANCEL_REASON_OPTIONAL')}
        />
      </Modal>
    </ModalStyled>
  );
};

const ModalStyled = styled(Modal)`
  .modal-header {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .header-name {
    font-weight: 600;
    font-size: 16px;
    color: ${colors.blue};
  }

  .header-sub {
    color: ${colors.grey};
    font-size: 12.5px;
  }

  .status-chip {
    display: inline-flex;
    align-items: center;
    font-size: 11.5px;
    font-weight: 700;
    padding: 2px 10px;
    border-radius: 999px;
    margin-left: 10px;
    vertical-align: middle;
  }

  .ant-modal-body {
    padding-top: 0;
  }

  /* Dark band with the when/where, bleeding to the modal edges per design. */
  .hero-band {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    /* Same green as the active nav item. */
    background: linear-gradient(135deg, ${colors.green}, #00c464);
    color: #ffffff;
    margin: 0 -24px 16px;
    padding: 20px 24px;
  }

  .hero-overline {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.85);
    margin-bottom: 4px;
  }

  .hero-day {
    font-size: 22px;
    font-weight: 800;
    text-transform: capitalize;
    line-height: 1.2;
  }

  .hero-time {
    font-size: 13.5px;
    color: rgba(255, 255, 255, 0.85);
    margin-top: 2px;
  }

  .hero-action {
    border-radius: 999px;
    border-color: rgba(255, 255, 255, 0.6);
    color: #ffffff;
    flex: none;

    &:hover,
    &:focus {
      border-color: #ffffff;
      color: #ffffff;
    }
  }

  .pending-banner {
    display: flex;
    align-items: center;
    gap: 10px;
    background: ${colors.orangeLight};
    color: ${colors.orange};
    font-weight: 600;
    font-size: 13.5px;
    border-radius: 10px;
    padding: 12px 14px;
    margin-bottom: 14px;
  }

  .location-card {
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid ${colors.greyLight};
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 14px;
  }

  .location-icon {
    color: ${colors.grey};
    font-size: 16px;
  }

  .location-text {
    flex: 1;
    min-width: 0;
  }

  .location-label {
    font-size: 11.5px;
    color: ${colors.grey};
  }

  .location-value {
    font-size: 14px;
    font-weight: 700;
    color: ${colors.blue};
  }

  .copy-link {
    color: ${colors.blue};
    font-weight: 700;
    font-size: 13.5px;
    cursor: pointer;
    flex: none;
  }

  .details-rows {
    margin-bottom: 4px;
  }

  .details-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 14px;
    padding: 10px 0;
    border-bottom: 1px solid ${colors.greyLight};
    font-size: 13.5px;

    &:last-child {
      border-bottom: none;
    }
  }

  .row-label {
    color: ${colors.grey};
  }

  .row-value {
    font-weight: 700;
    color: ${colors.blue};
    text-align: right;
    word-break: break-word;
  }

  .edit-cta {
    border: none;
    /* Same green as the active nav item. */
    background: linear-gradient(135deg, ${colors.green}, #00c464);
    color: #ffffff;
    font-weight: 700;

    &:hover,
    &:focus {
      background: linear-gradient(135deg, #00b25a, #00d76e);
      color: #ffffff;
    }
  }

  .detail-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-bottom: 8px;
  }

  .detail-cell {
    border: 1px solid ${colors.greyLight};
    border-radius: 10px;
    padding: 10px 13px;
  }

  .cell-label {
    font-size: 11.5px;
    color: ${colors.grey};
  }

  .cell-value {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 2px;
    font-size: 13.5px;
    font-weight: 500;
    color: ${colors.blue};
    word-break: break-word;

    .anticon {
      color: ${colors.grey};
      font-size: 14px;
    }
  }

  .grid-heading {
    margin: 16px 0 10px;
    font-size: 11.5px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    font-weight: 600;
    color: ${colors.grey};
  }

  .slot {
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid ${colors.greyLight};
    border-radius: 10px;
    padding: 11px 14px;
    margin-bottom: 8px;

    .anticon {
      color: ${colors.grey};
      font-size: 18px;
    }
  }

  .slot-date {
    font-weight: 500;
    font-size: 13.5px;
    color: ${colors.blue};
  }

  .slot-time {
    color: ${colors.grey};
    font-size: 12.5px;
  }

  .footer-left {
    display: flex;
    align-items: center;
    gap: 8px;

    /* The icon-only cancel button: square, glyph dead centre. */
    .ant-btn-icon-only {
      width: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  }

  .footer-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  /* Footer buttons per the design: tall, rounded, quiet borders. */
  .modal-footer-row .ant-btn {
    height: 44px;
    border-radius: 12px;
    font-weight: 700;
    font-size: 14px;
    padding: 0 18px;
    display: inline-flex;
    align-items: center;

    .anticon,
    svg {
      margin-right: 8px;
    }
  }

  .modal-footer-row .ant-btn-text.ant-btn-dangerous {
    padding: 0 6px;
    font-weight: 700;

    &:hover,
    &:focus {
      background: transparent;
      color: ${colors.redDark};
    }
  }

  .modal-footer-row .edit-cta {
    padding: 0 24px;
  }

  && .section-divider {
    margin: 20px 0 12px;
  }

  .modal-footer-row {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }

  .reschedule-row {
    display: flex;
    gap: 8px;
    align-items: center;

    > *:first-child {
      flex: 1;
    }
  }

  .full-width-picker {
    .ant-picker {
      width: 100%;
    }
  }
`;

export default InterviewActionsModal;
