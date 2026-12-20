import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { CandidateAvatar } from '@/pages/app/team/recruitment/components';
import { useApplicationProfile } from '@/pages/app/team/recruitment/hooks/useApplications';
import { useProposeTrial } from '@/pages/app/team/recruitment/hooks/useTrial';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import {
  AVAILABILITY_MOMENTS,
  AVAILABILITY_START_HOUR,
  AVAILABILITY_WEEKDAYS,
  availabilityMomentOf,
} from '@/pages/app/team/recruitment/utils/availability';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import AddressAutocomplete from '@/pages/public/recruitment/careers/AddressAutocomplete';
import colors from '@/styles/colors';
import { Button, Checkbox, DatePicker, Input, Modal, message } from 'antd';
import moment from 'moment';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

type Props = {
  open: boolean;
  applicationId: string;
  defaultDurationMinutes?: number;
  // The candidate's availability grid slots (monday_day, monday_evening...):
  // the proposed slots are computed from them and shown as a reminder.
  availability?: string[] | null;
  // Their free-text availability note from the application.
  availabilityNote?: string | null;
  candidateName?: string;
  jobTitle?: string | null;
  onClose: () => void;
  // Called after a successful proposal, on top of onClose.
  onProposed?: () => void;
};

const WEEKDAYS = AVAILABILITY_WEEKDAYS;
const MOMENTS = AVAILABILITY_MOMENTS;
const API_DATE = 'YYYY-MM-DDTHH:mm:ss';
const DURATIONS = [120, 240, 360, 480];
const MAX_SLOTS = 3;
// The trial starts when the window the candidate ticked starts: the generated
// slots and the out-of-availability warning read the same table.
const START_HOUR = AVAILABILITY_START_HOUR;

const momentOfSlot = availabilityMomentOf;
const weekdayOf = (value: moment.Moment): string => WEEKDAYS[value.isoWeekday() - 1];

// Next future occurrence of an availability slot, at that moment's start hour.
const nextOccurrence = (slot: string, weeksAhead = 0): moment.Moment | null => {
  const [day, part] = slot.split('_');
  const weekday = WEEKDAYS.indexOf(day);
  if (weekday < 0) return null;
  let date = moment()
    .isoWeekday(weekday + 1)
    .hour(START_HOUR[part] ?? 9)
    .minute(0)
    .second(0)
    .millisecond(0);
  while (date.isBefore(moment().add(12, 'hours'))) date = date.add(1, 'week');
  return date.add(weeksAhead, 'week');
};

// Up to three concrete datetimes read off the availability grid, earliest
// first. Recomputing pushes the offer a week further out.
const slotsFromAvailability = (availability: string[], weeksAhead = 0): moment.Moment[] =>
  availability
    .map((slot) => nextOccurrence(slot, weeksAhead))
    .filter((date): date is moment.Moment => !!date)
    .sort((a, b) => a.valueOf() - b.valueOf())
    .slice(0, MAX_SLOTS);

const ProposeTrialModal: React.FC<Props> = ({
  open,
  applicationId,
  defaultDurationMinutes,
  availability,
  availabilityNote,
  candidateName,
  jobTitle,
  onClose,
  onProposed,
}) => {
  const { t } = useTranslation('recruitment');
  const { activeDepartment } = useAppState();
  const propose = useProposeTrial();
  // Offering a trial moves the card out of Interview, which calls off
  // whatever was planned there and mails the candidate: the recruiter reads
  // that here, before pressing the button, since nothing happens until then.
  const { data: profile } = useApplicationProfile(open ? applicationId : undefined);
  const meeting = profile?.interview ?? null;
  const cancelsMeeting =
    !!meeting &&
    meeting.category !== 'trial' &&
    meeting.status !== 'cancelled' &&
    // One that already took place is history, not a cancellation.
    !(meeting.status === 'confirmed' && meeting.at && moment(meeting.at).isBefore(moment()));

  const grid = availability ?? [];
  const firstName = (candidateName ?? '').split(' ')[0];

  const [slots, setSlots] = useState<moment.Moment[]>([]);
  const [duration, setDuration] = useState(defaultDurationMinutes ?? 240);
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [requiresSignature, setRequiresSignature] = useState(true);
  const [round, setRound] = useState(0);

  const gridKey = grid.join(',');

  useEffect(() => {
    if (!open) return;
    // The trial happens at the venue unless the recruiter says otherwise, so
    // the address is filled in rather than offered.
    const venue = [activeDepartment?.fullAddress, activeDepartment?.zip, activeDepartment?.country]
      .map((part) => (part ?? '').trim())
      .filter(Boolean)
      .join(', ');
    setSlots(slotsFromAvailability(gridKey ? gridKey.split(',') : []));
    setDuration(defaultDurationMinutes ?? 240);
    setLocation(venue);
    setNote('');
    setRequiresSignature(true);
    setRound(0);
  }, [open, gridKey, defaultDurationMinutes, activeDepartment?.fullAddress, activeDepartment?.zip, activeDepartment?.country]);

  const durationLabel = useCallback(
    (minutes: number): string =>
      minutes >= 480 ? t('TRIAL.DURATION_FULL_DAY') : `${Math.floor(minutes / 60)} h`,
    [t],
  );

  // "Jeudi 27 août · 18:00 → 22:00", the way the slot cards read.
  const slotLabel = (value: moment.Moment): string => {
    const day = value.format('dddd D MMMM');
    return `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${value.format('HH:mm')} → ${value
      .clone()
      .add(duration, 'minutes')
      .format('HH:mm')}`;
  };

  // Either the slot sits on a declared availability, or the card says what the
  // candidate did declare that day.
  const slotFit = (value: moment.Moment): { ok: boolean; text: string } => {
    const day = weekdayOf(value);
    const part = momentOfSlot(value);
    const dayLabel = t(`PUBLIC.DAYS.${day.toUpperCase()}`);
    const partLabel = t(`TRIAL.GRID_${part.toUpperCase()}`).toLowerCase();

    if (grid.includes(`${day}_${part}`)) {
      return { ok: true, text: t('TRIAL.SLOT_MATCHES', { day: dayLabel, moment: partLabel }) };
    }

    const declared = MOMENTS.filter((m) => grid.includes(`${day}_${m}`)).map((m) =>
      t(`TRIAL.GRID_${m.toUpperCase()}`).toLowerCase(),
    );

    return {
      ok: false,
      text: declared.length
        ? t('TRIAL.SLOT_OUTSIDE_DECLARED', { day: dayLabel, moments: declared.join(' + ') })
        : t('TRIAL.SLOT_OUTSIDE_NOTHING', { day: dayLabel }),
    };
  };

  const recompute = () => {
    const next = round + 1;
    setRound(next);
    setSlots(slotsFromAvailability(grid, next));
  };

  const addSlot = () => {
    if (slots.length >= MAX_SLOTS) return;
    const taken = slots.map((s) => s.valueOf());
    const suggested = slotsFromAvailability(grid, round).find((s) => !taken.includes(s.valueOf()));
    const fallback = moment().add(2, 'days').hour(12).minute(0).second(0).millisecond(0);
    setSlots([...slots, suggested ?? fallback].sort((a, b) => a.valueOf() - b.valueOf()));
  };

  const replaceSlot = (index: number, value: moment.Moment | null) => {
    if (!value) return;
    setSlots(slots.map((slot, i) => (i === index ? value : slot)));
  };

  const submit = () => {
    const payloadSlots = slots.map((s) => s.format(API_DATE));
    if (!payloadSlots.length) {
      message.error(t('TRIAL.SLOT_REQUIRED'));
      return;
    }
    if (new Set(payloadSlots).size !== payloadSlots.length) {
      message.error(t('INTERVIEWS.FORM.SLOTS_DISTINCT'));
      return;
    }
    propose.mutate(
      {
        applicationId,
        payload: {
          slots: payloadSlots,
          durationMinutes: duration,
          location: location.trim() || null,
          message: note.trim() || null,
          requiresSignature,
        },
      },
      {
        onSuccess: (res) => {
          if (res.emailSent) message.success(t('TRIAL.PROPOSED_EMAILED'));
          else message.warning(t('TRIAL.PROPOSED_NO_EMAIL'));
          onClose();
          onProposed?.();
        },
        onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
      },
    );
  };

  const subtitle = [jobTitle, activeDepartment?.company, t('TRIAL.UNPAID')].filter(Boolean).join(' · ');

  return (
    <ModalStyled
      visible={open}
      onCancel={onClose}
      width={960}
      zIndex={1050}
      destroyOnClose
      title={
        <div className="trial-head">
          <CandidateAvatar name={candidateName || '?'} size={40} />
          <div>
            <div className="head-title">
              {candidateName ? t('TRIAL.PROPOSE_TITLE_TO', { name: candidateName }) : t('TRIAL.PROPOSE_TITLE')}
            </div>
            <div className="head-sub">{subtitle}</div>
          </div>
        </div>
      }
      footer={
        <div className="trial-footer">
          <span className="footer-recap">
            {t('TRIAL.RECAP', { n: slots.length, duration: durationLabel(duration) })}
          </span>
          <div className="footer-actions">
            <Button onClick={onClose}>{t('COMMON.CANCEL')}</Button>
            <Button className="green-button" type="primary" loading={propose.isLoading} onClick={submit}>
              {t('TRIAL.PROPOSE_SUBMIT')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="trial-split">
        <div className="col-left">
          <div className="block-head">
            <span className="block-title">
              {firstName ? t('TRIAL.AVAILABILITY_OF', { name: firstName }) : t('TRIAL.CANDIDATE_AVAILABILITY')}
            </span>
            <span className="block-aside">{t('TRIAL.AVAILABILITY_SOURCE')}</span>
          </div>
          <div className="availability-summary">
            {grid.length
              ? MOMENTS.filter((m) => grid.some((slot) => slot.endsWith(`_${m}`)))
                  .map(
                    (m) =>
                      `${t(`TRIAL.GRID_${m.toUpperCase()}`)} : ${WEEKDAYS.filter((d) => grid.includes(`${d}_${m}`))
                        .map((d) => t(`PUBLIC.DAYS.${d.toUpperCase()}`))
                        .join(', ')}`,
                  )
                  .join(' · ')
              : t('TRIAL.NO_AVAILABILITY')}
          </div>

          <div className="grid">
            <div className="grid-row head">
              <span className="row-label" />
              {WEEKDAYS.map((d) => (
                <span className="day-label" key={d}>
                  {t(`PUBLIC.DAYS.${d.toUpperCase()}`)}
                </span>
              ))}
            </div>
            {MOMENTS.map((m) => (
              <div className="grid-row" key={m}>
                <span className="row-label" title={t(`PUBLIC.MOMENT_HOURS.${m.toUpperCase()}`)}>
                  {t(`TRIAL.GRID_${m.toUpperCase()}`)}
                </span>
                {WEEKDAYS.map((d) => (
                  <span key={`${d}_${m}`} className={`cell${grid.includes(`${d}_${m}`) ? ' on' : ''}`} />
                ))}
              </div>
            ))}
          </div>
          <div className="legend">
            <span className="legend-item">
              <span className="dot on" />
              {t('TRIAL.LEGEND_AVAILABLE')}
            </span>
            <span className="legend-item">
              <span className="dot" />
              {t('TRIAL.LEGEND_UNAVAILABLE')}
            </span>
          </div>
          {availabilityNote && <div className="availability-note">{availabilityNote}</div>}

          <div className="field-label">{t('TRIAL.DURATION')}</div>
          <div className="pill-row">
            {DURATIONS.map((d) => (
              <button
                type="button"
                key={d}
                className={`pill${duration === d ? ' is-on' : ''}`}
                onClick={() => setDuration(d)}
              >
                {durationLabel(d)}
              </button>
            ))}
          </div>

          <div className="field-label">{t('TRIAL.LOCATION_LABEL')}</div>
          <div className="location-field">
            <Icon icon={['fas', 'location-dot']} className="location-icon" />
            <AddressAutocomplete
              value={location}
              onChange={setLocation}
              placeholder={t('TRIAL.LOCATION_LABEL')}
              onSelectAddress={(sug) =>
                setLocation(
                  [sug.address, [sug.zip, sug.city].filter(Boolean).join(' '), sug.country].filter(Boolean).join(', '),
                )
              }
            />
          </div>

          <div className="field-label">
            {t('TRIAL.MESSAGE_LABEL')} <span className="optional">{t('TRIAL.OPTIONAL')}</span>
          </div>
          <Input.TextArea
            rows={4}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('TRIAL.MESSAGE_PLACEHOLDER')}
          />
        </div>

        <div className="col-right">
          <div className="block-head">
            <span className="block-title">{t('TRIAL.SLOTS_TITLE')}</span>
            <button type="button" className="link-button" onClick={recompute} disabled={!grid.length}>
              {t('TRIAL.RECOMPUTE')}
            </button>
          </div>
          <div className="block-hint">{t('TRIAL.SLOTS_SUBTITLE')}</div>

          {slots.map((slot, index) => {
            const fit = slotFit(slot);
            return (
              <div className={`slot-card${fit.ok ? '' : ' warn'}`} key={slot.format()}>
                <Icon
                  icon={['fas', fit.ok ? 'circle-check' : 'circle-exclamation']}
                  className={`slot-icon${fit.ok ? '' : ' warn'}`}
                />
                <div className="slot-body">
                  <DatePicker
                    className="slot-picker"
                    bordered={false}
                    allowClear={false}
                    inputReadOnly
                    showTime={{ minuteStep: 15, format: 'HH:mm' }}
                    format={slotLabel}
                    value={slot}
                    onChange={(value) => replaceSlot(index, value)}
                    disabledDate={(current) => !!current && current < moment().startOf('day')}
                  />
                  <div className="slot-note">{fit.text}</div>
                </div>
                <button
                  type="button"
                  className="slot-remove"
                  onClick={() => setSlots(slots.filter((_, i) => i !== index))}
                >
                  <Icon icon={['fas', 'xmark']} />
                </button>
              </div>
            );
          })}

          {slots.length < MAX_SLOTS && (
            <button type="button" className="add-slot" onClick={addSlot}>
              <Icon icon={['fas', 'plus']} /> {t('TRIAL.ADD_SLOT')}
            </button>
          )}

          <label className={`contract-card${requiresSignature ? ' is-on' : ''}`}>
            <Checkbox checked={requiresSignature} onChange={(e) => setRequiresSignature(e.target.checked)} />
            <span>
              <span className="contract-title">{t('TRIAL.CONTRACT_TITLE')}</span>
              <span className="contract-hint">{t('TRIAL.CONTRACT_HINT')}</span>
            </span>
          </label>

          {cancelsMeeting && (
            <div className="cancel-note">
              <Icon icon={['fas', 'triangle-exclamation']} />
              <span>
                {t(`PIPELINE.MOVE_CANCELS_INTERVIEW${meeting?.status === 'confirmed' ? '' : '_PROPOSAL'}`, {
                  name: firstName || t('TRIAL.THE_CANDIDATE'),
                  date: meeting?.at ? moment(meeting.at).format('DD/MM/YYYY HH:mm') : '',
                })}
              </span>
            </div>
          )}

          <div className="flow-note">
            <Icon icon={['fas', 'envelope']} />
            <span>
              {t(requiresSignature ? 'TRIAL.FLOW_NOTE_SIGN' : 'TRIAL.FLOW_NOTE', {
                name: firstName || t('TRIAL.THE_CANDIDATE'),
              })}
            </span>
          </div>
        </div>
      </div>
    </ModalStyled>
  );
};

const ModalStyled = styled(Modal)`
  .ant-modal-header {
    padding: 18px 24px;
    border-bottom: 1px solid ${rc.line};
  }

  .ant-modal-body {
    padding: 0;
  }

  .ant-modal-footer {
    padding: 14px 24px;
    border-top: 1px solid ${rc.line};
  }

  .trial-head {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .head-title {
    font-size: 17px;
    font-weight: 700;
    color: ${rc.text};
    line-height: 1.2;
  }

  .head-sub {
    font-size: 12.5px;
    color: ${rc.textMuted};
    margin-top: 2px;
  }

  .trial-split {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: stretch;
  }

  .col-left {
    padding: 20px 24px 24px;
  }

  .col-right {
    padding: 20px 24px 24px;
    background: ${rc.surfaceAlt};
    border-left: 1px solid ${rc.line};
  }

  .block-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .block-title {
    font-size: 13.5px;
    font-weight: 700;
    color: ${rc.text};
  }

  .block-aside {
    font-size: 12px;
    color: ${rc.textFaint};
  }

  .block-hint {
    font-size: 12.5px;
    color: ${rc.textMuted};
    margin-bottom: 12px;
  }

  .availability-summary {
    font-size: 12.5px;
    color: ${rc.textMuted};
    margin: 4px 0 12px;
  }

  .grid-row {
    display: grid;
    grid-template-columns: 44px repeat(7, 1fr);
    gap: 6px;
    align-items: center;
    margin-bottom: 6px;
  }

  .row-label {
    font-size: 12px;
    color: ${rc.textMuted};
  }

  .day-label {
    font-size: 11.5px;
    color: ${rc.textFaint};
    text-align: center;
  }

  .cell {
    height: 26px;
    border-radius: 6px;
    background: ${rc.canvas};
    border: 1px solid ${rc.line};

    &.on {
      background: ${colors.green};
      border-color: ${colors.green};
    }
  }

  .legend {
    display: flex;
    gap: 16px;
    margin-top: 8px;
    font-size: 11.5px;
    color: ${rc.textMuted};
  }

  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .dot {
    width: 9px;
    height: 9px;
    border-radius: 3px;
    background: ${rc.canvas};
    border: 1px solid ${rc.line};

    &.on {
      background: ${colors.green};
      border-color: ${colors.green};
    }
  }

  .availability-note {
    margin-top: 10px;
    font-size: 12.5px;
    color: ${rc.text};
    white-space: pre-wrap;
  }

  .field-label {
    font-size: 13px;
    font-weight: 700;
    color: ${rc.text};
    margin: 20px 0 8px;
  }

  .optional {
    font-weight: 500;
    color: ${rc.textFaint};
  }

  .pill-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }

  .pill {
    border: 1px solid ${rc.lineStrong};
    background: #ffffff;
    border-radius: 8px;
    padding: 8px 0;
    font-size: 13px;
    font-weight: 600;
    color: ${rc.text};
    cursor: pointer;

    &.is-on {
      background: ${colors.green};
      border-color: ${colors.green};
      color: #ffffff;
    }
  }

  .location-field {
    position: relative;

    .location-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: ${rc.textFaint};
      z-index: 1;
    }

    /* antd AutoComplete sizes itself to its content unless told otherwise, and
       the address is the whole width of the column. */
    .ant-select {
      width: 100%;
    }

    input {
      padding-left: 26px;
    }
  }

  .link-button {
    border: 0;
    background: none;
    padding: 0;
    font-size: 12.5px;
    font-weight: 600;
    color: ${colors.green};
    cursor: pointer;

    &:disabled {
      color: ${rc.textFaint};
      cursor: default;
    }
  }

  .slot-card {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    background: #ffffff;
    border: 1px solid ${rc.line};
    border-radius: 10px;
    padding: 12px 12px 12px 14px;
    margin-bottom: 8px;

    &.warn {
      background: #fff8f0;
      border-color: #f7d7b0;
    }
  }

  .slot-icon {
    color: ${colors.green};
    margin-top: 3px;

    &.warn {
      color: ${rc.orange};
    }
  }

  .slot-body {
    flex: 1;
    min-width: 0;
  }

  .slot-picker {
    padding: 0;
    width: 100%;

    input {
      font-size: 13.5px;
      font-weight: 700;
      color: ${rc.text};
      cursor: pointer;
    }

    .ant-picker-suffix {
      display: none;
    }
  }

  .slot-note {
    font-size: 11.5px;
    color: ${rc.textMuted};
    margin-top: 2px;
  }

  .slot-card.warn .slot-note {
    color: ${rc.orange};
  }

  .slot-remove {
    border: 0;
    background: none;
    color: ${rc.textFaint};
    cursor: pointer;
    padding: 0 2px;
  }

  .add-slot {
    width: 100%;
    border: 1px dashed ${rc.lineStrong};
    border-radius: 10px;
    background: none;
    padding: 10px 0;
    font-size: 13px;
    color: ${rc.textMuted};
    cursor: pointer;
  }

  .contract-card {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    background: #ffffff;
    border: 1px solid ${rc.line};
    border-radius: 10px;
    padding: 12px 14px;
    margin-top: 14px;
    cursor: pointer;

    &.is-on {
      border-color: ${colors.green};
    }

    .ant-checkbox-checked .ant-checkbox-inner {
      background: ${colors.green};
      border-color: ${colors.green};
    }
  }

  .contract-title {
    display: block;
    font-size: 13.5px;
    font-weight: 700;
    color: ${rc.text};
  }

  .contract-hint {
    display: block;
    font-size: 11.5px;
    color: ${rc.textMuted};
    margin-top: 2px;
  }

  .cancel-note {
    display: flex;
    gap: 8px;
    background: #fff4f2;
    border-radius: 10px;
    padding: 12px 14px;
    margin-top: 14px;
    font-size: 12px;
    font-weight: 600;
    color: ${colors.red};
  }

  .flow-note {
    display: flex;
    gap: 8px;
    background: ${rc.tint};
    border-radius: 10px;
    padding: 12px 14px;
    margin-top: 14px;
    font-size: 12px;
    color: ${rc.teal};
  }

  .trial-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .footer-recap {
    font-size: 12.5px;
    color: ${rc.textMuted};
  }

  .footer-actions {
    display: flex;
    gap: 10px;
  }

  && .green-button {
    background: ${colors.green};
    border-color: ${colors.green};
  }

  @media (max-width: 900px) {
    .trial-split {
      grid-template-columns: 1fr;
    }

    .col-right {
      border-left: 0;
      border-top: 1px solid ${rc.line};
    }
  }
`;

export default ProposeTrialModal;
