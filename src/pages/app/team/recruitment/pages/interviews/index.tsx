import Icon from '@/components/icon/Icon';
import { Interview, InterviewType } from '@/pages/app/team/recruitment/types';
import { useApplicationProfile } from '@/pages/app/team/recruitment/hooks/useApplications';
import { useInterviews } from '@/pages/app/team/recruitment/hooks/useInterviews';
import { CandidateDrawer, FilterRadioGroup } from '@/pages/app/team/recruitment/components';
import { INTERVIEW_CATEGORY_KEY, INTERVIEW_TYPE_KEY } from '@/pages/app/team/recruitment/constants';
import { Alert, Button, Spin, Tooltip, message } from 'antd';
import moment, { Moment } from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled, { css } from 'styled-components';
import colors from '@/styles/colors';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import DayNumber from './DayNumber';
import InterviewActionsModal from './InterviewActionsModal';
import ScheduleInterviewModal from './ScheduleInterviewModal';

const clickableCell = css`
  cursor: pointer;
  &:hover {
    background: ${rc.tint};
  }
  &:hover .add-hint {
    opacity: 1;
  }
`;

type CalendarView = 'week' | 'month';

type CalendarEntry = { key: string; interview: Interview; when: string; tentative: boolean };

const TYPE_ICON: Record<InterviewType, React.ReactNode> = {
  phone: <Icon icon={['fas', 'phone']} />,
  on_site: <Icon icon={['fas', 'location-dot']} />,
  video: <Icon icon={['fas', 'video']} />,
};

const InterviewsPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const [view, setView] = useState<CalendarView>('month');
  const [anchor, setAnchor] = useState<Moment>(() => moment());

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [presetDate, setPresetDate] = useState<Moment | null>(null);
  const [actionsFor, setActionsFor] = useState<Interview | null>(null);
  const [candidateAppId, setCandidateAppId] = useState<string | undefined>();
  const [candidateOpen, setCandidateOpen] = useState(false);

  const { data, isLoading, isError } = useInterviews({ perPage: 100 });
  const interviews = data?.interviews ?? [];
  const { data: profile, isError: profileError } = useApplicationProfile(candidateOpen ? candidateAppId : undefined);

  useEffect(() => {
    if (profileError) {
      message.error(t('COMMON.LOAD_ERROR'));
      setCandidateOpen(false);
    }
  }, [profileError, t]);

  const today = moment();
  const entries = useMemo(() => {
    const out: CalendarEntry[] = [];
    interviews.forEach((iv) => {
      // A cancelled meeting is not happening: it leaves the planning instead
      // of sitting there struck through. The pipeline card carries the alert.
      if (iv.status === 'cancelled') return;
      if (iv.status === 'proposed') {
        (iv.proposedSlots ?? []).forEach((s) =>
          out.push({ key: `${iv.id}-${s.id}`, interview: iv, when: s.startsAt, tentative: true }),
        );
      } else if (iv.scheduledAt) {
        out.push({ key: iv.id, interview: iv, when: iv.scheduledAt, tentative: false });
      }
    });
    return out;
  }, [interviews]);
  const entriesByDay = useMemo(() => {
    const grouped = new Map<string, CalendarEntry[]>();
    entries.forEach((e) => {
      const key = moment(e.when).format('YYYY-MM-DD');
      const list = grouped.get(key);
      if (list) list.push(e);
      else grouped.set(key, [e]);
    });
    return grouped;
  }, [entries]);
  const entriesOn = (day: Moment) => entriesByDay.get(day.format('YYYY-MM-DD')) ?? [];

  const step = (dir: 1 | -1) => setAnchor((a) => a.clone().add(dir, view === 'week' ? 'weeks' : 'months'));

  const weekStart = anchor.clone().startOf('isoWeek');
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => weekStart.clone().add(i, 'days')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weekStart.format('YYYY-MM-DD')],
  );

  const gridStart = anchor.clone().startOf('month').startOf('isoWeek');
  const monthCells = useMemo(
    () => Array.from({ length: 42 }, (_, i) => gridStart.clone().add(i, 'days')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gridStart.format('YYYY-MM-DD')],
  );
  const weekdayLabels = weekDays.map((d) => d.format('ddd'));

  const openInterview = (iv: Interview) => setActionsFor(iv);
  const viewCandidate = (iv: Interview) => {
    setCandidateAppId(iv.applicationId);
    setActionsFor(null);
    setCandidateOpen(true);
  };
  const openSchedule = () => {
    setPresetDate(null);
    setScheduleOpen(true);
  };
  const canScheduleOn = (day: Moment) => !day.isBefore(today, 'day');
  const openScheduleOn = (day: Moment) => {
    setPresetDate(day);
    setScheduleOpen(true);
  };

  const renderPill = (entry: CalendarEntry) => {
    const { interview: iv, when, tentative } = entry;
    const past = moment(when).isBefore(moment());
    // Confirmed at a glance: a slot is settled once the candidate (or the
    // recruiter) locked the date; proposals, cancellations and no-shows are not.
    const settled = ['confirmed', 'scheduled', 'completed'].includes(iv.status) && !tentative;
    const kindLabel = iv.category ? t(INTERVIEW_CATEGORY_KEY[iv.category]) : t(INTERVIEW_TYPE_KEY[iv.type]);
    return (
      <Tooltip key={entry.key} title={`${kindLabel} · ${t(INTERVIEW_TYPE_KEY[iv.type])}`}>
        <div
          className={`pill${iv.status === 'cancelled' ? ' cancelled' : ''}${tentative ? ' tentative' : ''}${
            past ? ' past' : ''
          }${iv.category === 'trial' ? ' trial' : ''}`}
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            openInterview(iv);
          }}
        >
          <div className="pill-meta">
            <span className="confirm-mark" aria-label={settled ? 'confirmed' : 'not confirmed'}>
              {settled ? '✅' : '❌'}
            </span>
            {TYPE_ICON[iv.type]}
            {moment(when).format('HH:mm')}
            <span className={`kind-tag${iv.category === 'trial' ? ' trial' : ''}`}>{kindLabel}</span>
          </div>
          <div className="pill-name">{iv.candidateName}</div>
          {iv.jobTitle && <div className="pill-job">{iv.jobTitle}</div>}
        </div>
      </Tooltip>
    );
  };

  const renderWeekView = () => (
    <div className="grid-7">
      {weekDays.map((day) => (
        <div className="header-cell" key={`wh-${day.format('YYYY-DDD')}`}>
          <span className="week-header-inner">
            <span className="weekday-name">{day.format('ddd')}</span>
            <DayNumber day={day} isToday={day.isSame(today, 'day')} />
          </span>
        </div>
      ))}
      {weekDays.map((day) => (
        <div
          className={`week-body-cell${day.isSame(today, 'day') ? ' is-today' : ''}${
            canScheduleOn(day) ? ' clickable' : ''
          }`}
          key={`wb-${day.format('YYYY-DDD')}`}
          onClick={() => canScheduleOn(day) && openScheduleOn(day)}
        >
          {entriesOn(day).map(renderPill)}
          {canScheduleOn(day) && (
            <div className="add-hint">
              <Icon icon={['fas', 'plus']} /> {t('INTERVIEWS.PROPOSE')}
            </div>
          )}
        </div>
      ))}
    </div>
  );

  const renderMonthView = () => (
    <div className="grid-7">
      {weekdayLabels.map((label) => (
        <div className="header-cell" key={`mh-${label}`}>
          {label}
        </div>
      ))}
      {monthCells.map((day) => {
        const inMonth = day.isSame(anchor, 'month');
        const clickable = inMonth && canScheduleOn(day);
        return (
          <div
            className={`month-cell${day.isSame(today, 'day') ? ' is-today' : ''}${inMonth ? ' in-month' : ''}${
              clickable ? ' clickable' : ''
            }`}
            key={`mc-${day.format('YYYY-DDD')}`}
            onClick={() => clickable && openScheduleOn(day)}
          >
            <div className="month-day-number-wrap">
              <DayNumber day={day} isToday={day.isSame(today, 'day')} />
            </div>
            {entriesOn(day).map(renderPill)}
            {clickable && (
              <div className="add-hint">
                <Icon icon={['fas', 'plus']} /> {t('INTERVIEWS.PROPOSE')}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const rangeLabel =
    view === 'week'
      ? `${weekStart.format('DD MMM')} – ${weekDays[6].format('DD MMM YYYY')}`
      : anchor.format('MMMM YYYY');

  return (
    <div className={className}>
      <div className="calendar-toolbar">
        <div className="calendar-controls">
          <FilterRadioGroup
            value={view}
            onChange={(e) => setView(e.target.value)}
            options={[
              { label: t('INTERVIEWS.WEEK'), value: 'week' },
              { label: t('INTERVIEWS.MONTH'), value: 'month' },
            ]}
          />
          <Button.Group className="date-nav">
            <Button icon={<Icon icon={['fas', 'chevron-left']} />} onClick={() => step(-1)} />
            <Button onClick={() => setAnchor(moment())}>{t('INTERVIEWS.TODAY')}</Button>
            <Button icon={<Icon icon={['fas', 'chevron-right']} />} onClick={() => step(1)} />
          </Button.Group>
          <span className="range-label">{rangeLabel}</span>
        </div>
        <Button className="green-button" type="primary" icon={<Icon icon={['fas', 'plus']} />} onClick={openSchedule}>
          {t('INTERVIEWS.PROPOSE')}
        </Button>
      </div>

      {isError && <Alert className="info-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}

      <Spin spinning={isLoading}>
        <div className="calendar-card">{view === 'week' ? renderWeekView() : renderMonthView()}</div>
      </Spin>

      <InterviewActionsModal
        interview={actionsFor}
        visible={actionsFor !== null}
        onClose={() => setActionsFor(null)}
        onViewCandidate={() => actionsFor && viewCandidate(actionsFor)}
      />

      <ScheduleInterviewModal
        visible={scheduleOpen}
        presetDate={presetDate}
        onCancel={() => setScheduleOpen(false)}
      />

      <CandidateDrawer application={profile ?? null} open={candidateOpen} onClose={() => setCandidateOpen(false)} />
    </div>
  );
};

const InterviewsPageStyled = styled(InterviewsPage)`
  .calendar-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  .range-label {
    font-size: 13px;
    font-weight: 600;
    color: ${rc.text};
  }

  .calendar-controls {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  /* One bordered white group holding the three controls, matching the segmented
     control beside it rather than reading as three separate buttons. */
  .date-nav {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px;
    border: 1px solid ${rc.line};
    border-radius: ${rc.radiusMd}px;
    background: ${rc.surface};

    .ant-btn {
      height: auto;
      display: inline-flex;
      align-items: center;
      padding: 7px 12px;
      border: none;
      border-radius: ${rc.radiusSm}px !important;
      background: transparent;
      color: ${rc.textMuted};
      font-size: 13px;
      font-weight: 600;
      box-shadow: none;

      &:hover,
      &:focus {
        background: ${rc.surfaceAlt};
        color: ${rc.text};
        border: none;
      }
    }
  }

  /* Primary action stays on Shyfter's own button green rather than the design
     system's brighter flash, so it matches every other CTA in the app. */
  && .green-button {
    background: ${colors.green};
    border-color: ${colors.green};
  }

  .info-alert {
    margin-bottom: 12px;
  }

  .calendar-card {
    background: ${rc.surface};
    border: 1px solid ${rc.line};
    border-radius: ${rc.radiusLg}px;
    overflow: hidden;
    margin-bottom: 18px;
  }

  .grid-7 {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
  }

  .header-cell {
    padding: 12px;
    font-size: 12px;
    font-weight: 600;
    color: ${rc.textMuted};
    background: ${rc.surfaceAlt};
    border-bottom: 1px solid ${rc.line};
    border-right: 1px solid ${rc.line};
  }

  .week-header-inner {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .weekday-name {
    color: ${rc.textFaint};
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .day-number-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    font-weight: 700;
    font-size: 12px;
    background: transparent;
    color: ${rc.text};

    &.is-today {
      background: ${rc.green};
      color: ${rc.teal};
    }
  }

  .week-body-cell {
    position: relative;
    min-height: 260px;
    padding: 8px;
    border-right: 1px solid ${rc.line};
    background: transparent;

    &.is-today {
      background: ${rc.tint};
    }

    &.clickable {
      ${clickableCell};
    }
  }

  .month-cell {
    position: relative;
    min-height: 96px;
    padding: 6px;
    border-bottom: 1px solid ${rc.line};
    border-right: 1px solid ${rc.line};
    background: transparent;
    opacity: 0.4;

    &.is-today {
      background: ${rc.tint};
    }

    &.in-month {
      opacity: 1;
    }

    &.clickable {
      ${clickableCell};
    }
  }

  .month-day-number-wrap {
    margin-bottom: 4px;
  }

  .add-hint {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    margin-top: 4px;
    min-height: 22px;
    padding: 2px 6px;
    border: 1px dashed ${rc.green};
    border-radius: ${rc.radiusSm}px;
    background: ${rc.surface};
    color: ${rc.teal};
    font-size: 12px;
    opacity: 0;
    transition: opacity 0.12s ease;
    pointer-events: none;
  }

  /* Scheduled interviews read as green, the ones still awaiting a reply as
     amber, so the calendar shows at a glance what needs chasing. */
  .pill {
    background: ${rc.tint};
    border: 1px solid transparent;
    border-left: 3px solid ${rc.green};
    border-radius: ${rc.radiusSm}px;
    padding: 5px 8px;
    margin-bottom: 6px;
    cursor: pointer;
    font-size: 11px;
    color: ${rc.text};
    opacity: 1;

    &.tentative {
      background: rgba(245, 158, 92, 0.12);
      border-left-color: ${rc.orange};
    }

    &.past {
      background: ${rc.surfaceAlt};
      border-left-color: ${rc.textFaint};
      opacity: 0.7;
    }

    &.cancelled {
      background: ${rc.surfaceAlt};
      border-left-color: ${rc.red};
      opacity: 0.6;
      text-decoration: line-through;
    }
  }

  .tentative-tag {
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    color: ${rc.textMuted};
    background: ${rc.surface};
    border-radius: ${rc.radiusPill}px;
    padding: 1px 6px;
  }

  .confirm-mark {
    font-size: 10px;
    line-height: 1;
  }

  .kind-tag {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: ${rc.textMuted};
    background: ${rc.surface};
    border-radius: ${rc.radiusPill}px;
    padding: 1px 6px;

    &.trial {
      color: #6d28d9;
      background: #f1e9fe;
    }
  }

  .pill.trial {
    border-left: 3px solid #8b5cf6;
  }

  .pill-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    color: ${rc.textMuted};
    font-size: 11px;
  }

  .pill-name {
    font-weight: 600;
    font-size: 12px;
    color: ${rc.text};
  }

  .pill-job {
    font-size: 11px;
    color: ${rc.textMuted};
  }
`;

export default InterviewsPageStyled;
