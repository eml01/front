import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { Interview, InterviewCategory, InterviewType } from '@/pages/app/team/recruitment/types';
import {
  InterviewerInput,
  InterviewWritePayload,
  ProposeInterviewPayload,
} from '@/pages/app/team/recruitment/types/interviews';
import {
  useInterviewers,
  useInterviews,
  useCancelInterview,
  useProposeInterview,
  useResendInterviewEmail,
  useUpdateInterview,
} from '@/pages/app/team/recruitment/hooks/useInterviews';
import {
  useApplicationProfile,
  useApplications,
  useMarkExternalInterview,
} from '@/pages/app/team/recruitment/hooks/useApplications';
import {
  AVAILABILITY_WEEKDAYS,
  availabilityOccurrences,
  nearestAvailabilitySlot,
} from '@/pages/app/team/recruitment/utils/availability';
import { INTERVIEW_CATEGORY_KEY, INTERVIEW_TYPE_KEY } from '@/pages/app/team/recruitment/constants';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { CandidateAvatar, SearchInput } from '@/pages/app/team/recruitment/components';
import { FormDate, FormInput, FormSelect } from '@/pages/app/components/form';
import { Alert, Button, DatePicker, Drawer, Form, Select, message } from 'antd';
import moment from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import colors from '@/styles/colors';

type Props = {
  visible: boolean;
  onCancel: () => void;
  /** Opened by a move towards the interview stage. The card has not moved:
      the proposal is what moves it, so closing changes nothing. Only the
      "already arranged" shortcut is offered on top. */
  fromStageMove?: boolean;
  interview?: Interview | null;
  applicationId?: string;
  presetDate?: moment.Moment | null;
  // Called after a successful proposal, on top of onCancel.
  onProposed?: () => void;
  className?: string;
};

type ScheduleForm = {
  appId?: string;
  type: InterviewType;
  category: InterviewCategory;
  slots: (moment.Moment | null)[];
  scheduledAt: moment.Moment | null;
  durationMinutes: number;
  location: string;
  videoLink: string;
  interviewerIds: string[];
  otherInterviewers: string;
};

const TYPES: InterviewType[] = ['video', 'phone', 'on_site'];
const TYPE_ICON: Record<InterviewType, [string, string]> = {
  video: ['fas', 'video'],
  phone: ['fas', 'phone'],
  on_site: ['fas', 'location-dot'],
};
const CATEGORIES: InterviewCategory[] = ['exploratory', 'technical_case'];
const DURATIONS = [15, 30, 45, 60];
const API_DATE = 'YYYY-MM-DDTHH:mm:ss';
const OTHER_INTERVIEWER = '__other__';
// Same params as the planning page, so the two share one query instead of
// firing a second request. 100 is the API maximum: asking for more is a 422.
const PLANNING_PARAMS = { perPage: 100 };

// "Lundi 23/08/2026 10:00": weekday first, capitalized (moment gives it
// lowercase in French).
const slotDisplayFormat = (value: moment.Moment): string => {
  const text = value.format('dddd DD/MM/YYYY HH:mm');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const datePickerProps = {
  showTime: { minuteStep: 15, format: 'HH:mm' },
  format: slotDisplayFormat,
  disabledDate: (current: moment.Moment) => !!current && current < moment().startOf('day'),
};

/**
 * The venue address, but only when it is actually one.
 *
 * department.fulladdress is filled from an address picker and some departments
 * hold nothing but the country ("Belgique"), with address, zip and city equally
 * useless. Prefilling that would put a meaningless location on an invitation
 * sent to a candidate, so anything without a street number or a comma is
 * treated as absent and the recruiter fills the field themselves.
 */
const usableVenueAddress = (fullAddress?: string | null): string => {
  const value = (fullAddress ?? '').trim();
  if (!value) return '';
  return /\d/.test(value) || value.includes(',') ? value : '';
};

const ScheduleInterviewModal: React.FC<Props> = ({
  visible,
  onCancel,
  fromStageMove,
  interview,
  applicationId,
  presetDate,
  onProposed,
  className,
}) => {
  const { t } = useTranslation('recruitment');
  const { activeDepartment } = useAppState();
  const propose = useProposeInterview();
  const update = useUpdateInterview();
  const [form] = Form.useForm<ScheduleForm>();
  const type = Form.useWatch('type', form);
  const duration = Form.useWatch('durationMinutes', form);
  const watchedAppId = Form.useWatch('appId', form);
  const watchedInterviewers: string[] = Form.useWatch('interviewerIds', form) ?? [];
  const showOtherInterviewer = watchedInterviewers.includes(OTHER_INTERVIEWER);
  const isEditing = interview != null;
  const lockedApp = applicationId ?? interview?.applicationId;

  const { data: appData, isError: appsError } = useApplications({ perPage: 100 });
  const applications = appData?.applications ?? [];
  const selectableApplications = applications.filter(
    (a) => a.id === lockedApp || !(a.stage?.isHired || a.stage?.isRejected || a.hiredAt || a.rejectedAt),
  );
  // The watch stops reporting as soon as the appId field leaves the DOM, which
  // it does whenever this drawer swaps to the existing-interview panel. The
  // store still holds the value, so it is the fallback: without it the id
  // vanishes, the panel closes, the id comes back, and the two swap forever.
  const selectedAppId = lockedApp ?? watchedAppId ?? (form.getFieldValue('appId') as string | undefined);
  const selectedApp = applications.find((a) => a.id === selectedAppId);
  const availability = selectedApp?.interviewAvailability ?? null;
  // The list rows only carry the basics; the full profile brings the
  // availability grid the candidate ticked when applying.
  const { data: fullApp } = useApplicationProfile(visible && selectedAppId ? selectedAppId : undefined);
  const availabilityGrid = fullApp?.candidateDetails?.availability ?? [];
  const markExternal = useMarkExternalInterview();
  // Used to skip a slot the recruiter is already busy on.
  const { data: plannedData } = useInterviews(PLANNING_PARAMS);
  const resend = useResendInterviewEmail();
  const cancelExisting = useCancelInterview();
  // An interview already in flight for this application: pending on the
  // candidate, or locked in the future. A trial is stored the same way but is
  // not one: showing it here would call the trial an interview, and offer to
  // cancel or resend it as one.
  const liveMeeting = (list: Interview[]) =>
    list.find((iv) => iv.status === 'proposed') ??
    list.find(
      (iv) =>
        (iv.status === 'confirmed' || iv.status === 'scheduled') &&
        iv.scheduledAt &&
        moment(iv.scheduledAt).isAfter(moment()),
    ) ??
    null;

  const openInterview = useMemo(
    () => liveMeeting((fullApp?.interviews ?? []).filter((iv) => iv.category !== 'trial')),
    [fullApp],
  );

  // Proposing an interview takes the card out of the trial column, which
  // calls the trial off and mails the candidate: say so before the button is
  // pressed, since nothing happens until then.
  const openTrial = useMemo(
    () => liveMeeting((fullApp?.interviews ?? []).filter((iv) => iv.category === 'trial')),
    [fullApp],
  );
  const [reschedule, setReschedule] = useState(false);

  // The next availability of the candidate that is neither already proposed
  // here nor colliding with something in the planning.
  const suggestSlot = (): moment.Moment | null => {
    const duration = (form.getFieldValue('durationMinutes') as number) || 30;
    const taken = ((form.getFieldValue('slots') as (moment.Moment | null)[]) ?? [])
      .filter(Boolean)
      .map((slot) => (slot as moment.Moment).valueOf());

    const busy = (plannedData?.interviews ?? [])
      .filter((iv) => iv.id !== interview?.id && !['cancelled', 'no_show'].includes(iv.status))
      .flatMap((iv) => {
        const points = [iv.scheduledAt, ...(iv.proposedSlots ?? []).map((s) => s.startsAt)].filter(Boolean);
        return points.map((at) => ({ start: moment(at as string), minutes: iv.durationMinutes || 30 }));
      });

    const free = (candidate: moment.Moment): boolean => {
      const end = candidate.clone().add(duration, 'minutes');
      return !busy.some(({ start, minutes }) => candidate.isBefore(start.clone().add(minutes, 'minutes')) && start.isBefore(end));
    };

    return (
      availabilityOccurrences(availabilityGrid).find(
        (candidate) => !taken.includes(candidate.valueOf()) && free(candidate),
      ) ?? null
    );
  };
  const showExisting = visible && !isEditing && !!openInterview && !reschedule;
  const candidateName = selectedApp
    ? `${selectedApp.candidateDetails.firstName} ${selectedApp.candidateDetails.lastName}`
    : '';
  const candidateFirstName = selectedApp?.candidateDetails.firstName ?? '';

  const { data: interviewers = [] } = useInterviewers();
  const [interviewerSearch, setInterviewerSearch] = useState('');

  // A department can have dozens of admins, so the list is searchable. Anyone
  // already picked stays visible regardless of the term, otherwise a search
  // would hide a selection you cannot then see to undo.
  const visibleInterviewers = useMemo(() => {
    const term = interviewerSearch.trim().toLowerCase();
    if (!term) return interviewers;
    return interviewers.filter((iv) => iv.name.toLowerCase().includes(term) || watchedInterviewers.includes(iv.id));
  }, [interviewers, interviewerSearch, watchedInterviewers]);

  useEffect(() => {
    if (appsError) {
      message.error(t('COMMON.LOAD_ERROR'));
    }
  }, [appsError, t]);

  useEffect(() => {
    if (!visible) return;
    setReschedule(false);
    setInterviewerSearch('');
    const adhoc = (interview?.interviewers ?? []).filter((iv) => !iv.userId);
    form.setFieldsValue({
      appId: applicationId ?? interview?.applicationId,
      type: interview?.type ?? 'video',
      category: interview?.category ?? 'exploratory',
      slots: [!interview && presetDate ? presetDate.clone().hour(9).minute(0).second(0).millisecond(0) : null],
      scheduledAt: interview?.scheduledAt ? moment(interview.scheduledAt) : null,
      durationMinutes: interview?.durationMinutes ?? 30,
      // On-site interviews happen at the venue unless told otherwise, so the
      // department's own address is the sensible starting point.
      location: interview?.location ?? usableVenueAddress(activeDepartment?.fullAddress),
      videoLink: interview?.videoLink ?? '',
      interviewerIds: [
        ...(interview?.interviewers ?? []).map((iv) => iv.userId).filter(Boolean),
        ...(adhoc.length ? [OTHER_INTERVIEWER] : []),
      ],
      otherInterviewers: adhoc
        .map((iv) => iv.name)
        .filter(Boolean)
        .join(', '),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, interview, applicationId, form, presetDate?.valueOf(), activeDepartment?.fullAddress]);

  // Once the profile arrives, prefill the first proposed slot with the
  // nearest slot the candidate declared, unless the recruiter already typed.
  useEffect(() => {
    if (!visible || interview || presetDate) return;
    const current = form.getFieldValue('slots') as (moment.Moment | null)[] | undefined;
    if (current?.some((slot) => !!slot)) return;
    const nearest = nearestAvailabilitySlot(availabilityGrid);
    if (nearest) form.setFieldsValue({ slots: [nearest] });
  }, [visible, interview, presetDate, form, availabilityGrid.join(',')]);

  const toggleInterviewer = (id: string) => {
    const current: string[] = form.getFieldValue('interviewerIds') ?? [];
    form.setFieldsValue({
      interviewerIds: current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    });
  };

  const submit = async () => {
    let values: ScheduleForm;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const wantsOther = values.interviewerIds.includes(OTHER_INTERVIEWER);
    const others: InterviewerInput[] = wantsOther
      ? (values.otherInterviewers || '')
          .split(/[,\n]/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((v) => (v.includes('@') ? { email: v, isRequired: true } : { name: v, isRequired: true }))
      : [];
    const shared = {
      type: values.type,
      durationMinutes: values.durationMinutes,
      location: values.type === 'on_site' ? values.location.trim() || null : null,
      videoLink: values.type === 'video' ? values.videoLink.trim() || null : null,
      interviewerIds: [
        ...values.interviewerIds
          .filter((id) => id !== OTHER_INTERVIEWER)
          .map((userId): InterviewerInput => ({ userId, isRequired: true })),
        ...others,
      ],
    };

    if (shared.interviewerIds.length === 0) {
      message.error(t('INTERVIEWS.FORM.INTERVIEWER_REQUIRED'));
      return;
    }

    const onError = (e: unknown) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR')));

    if (isEditing && interview) {
      const payload: Partial<InterviewWritePayload> = {
        ...shared,
        scheduledAt: values.scheduledAt!.clone().utc().format(API_DATE),
      };
      update.mutate({ id: interview.id, payload }, { onSuccess: onCancel, onError });
      return;
    }

    const slots = (values.slots ?? [])
      .filter((m): m is moment.Moment => !!m)
      .map((m) => m.clone().utc().format(API_DATE));
    if (!slots.length) {
      message.error(t('INTERVIEWS.FORM.SLOT_REQUIRED'));
      return;
    }
    if (new Set(slots).size !== slots.length) {
      message.error(t('INTERVIEWS.FORM.SLOTS_DISTINCT'));
      return;
    }
    // With a locked application the appId field is never mounted, so it is
    // absent from validateFields(); the prop carries the id instead.
    const payload: ProposeInterviewPayload = {
      applicationId: (lockedApp ?? values.appId)!,
      category: values.category,
      slots,
      ...shared,
      // Rescheduling over a pending proposal supersedes it server-side.
      replaceExisting: !!openInterview && reschedule,
    };
    propose.mutate(payload, {
      onSuccess: (res) => {
        if (res.emailSent) message.success(t('INTERVIEWS.PROPOSED_EMAILED'));
        else message.warning(t('INTERVIEWS.PROPOSED_NO_EMAIL'));
        onCancel();
        onProposed?.();
      },
      onError,
    });
  };

  return (
    <DrawerStyled
      className={className}
      visible={visible}
      onClose={onCancel}
      width={860}
      /* Sits over the candidate drawer it is opened from, so antd's default
         stacking is not enough. */
      zIndex={1050}
      title={
        <div className="modal-title">
          {candidateName && <CandidateAvatar name={candidateName} size={40} />}
          <div>
            <div className="title-main">
              {isEditing
                ? t('INTERVIEWS.EDIT')
                : candidateName
                ? t('INTERVIEWS.PROPOSE_TO', { name: candidateName })
                : t('INTERVIEWS.PROPOSE')}
            </div>
            {selectedApp?.jobTitle && <div className="title-sub">{selectedApp.jobTitle}</div>}
          </div>
        </div>
      }
      footer={
        showExisting ? (
          <div className="drawer-actions">
            <Button onClick={onCancel}>{t('COMMON.CANCEL')}</Button>
            <div className="drawer-actions-right">
              <Button
                danger
                loading={cancelExisting.isLoading}
                onClick={() =>
                  openInterview &&
                  cancelExisting.mutate(
                    { id: openInterview.id, reason: t('INTERVIEWS.EXISTING.CANCEL_REASON') },
                    {
                      onSuccess: () => {
                        message.success(t('INTERVIEWS.EXISTING.CANCELLED_OK'));
                        setReschedule(true);
                      },
                      onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
                    },
                  )
                }
              >
                {t('INTERVIEWS.EXISTING.CANCEL_RESCHEDULE')}
              </Button>
              <Button
                className="green-button"
                type="primary"
                loading={resend.isLoading}
                onClick={() =>
                  openInterview &&
                  resend.mutate(openInterview.id, {
                    onSuccess: (sent) => {
                      message.success(t(sent ? 'INTERVIEWS.EXISTING.RESEND_OK' : 'INTERVIEWS.PROPOSED_NO_EMAIL'));
                      onCancel();
                    },
                    onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
                  })
                }
              >
                {t('INTERVIEWS.EXISTING.RESEND')}
              </Button>
            </div>
          </div>
        ) : (
        <div className="drawer-actions">
          <Button onClick={onCancel}>{t('COMMON.CANCEL')}</Button>
          <div className="drawer-actions-right">
            {fromStageMove && !isEditing && (
              <Button
                loading={markExternal.isLoading}
                onClick={() => {
                  // Arranged outside Shyfter: record it so the card stops
                  // asking for a date instead of just closing the drawer.
                  if (!selectedAppId) {
                    onCancel();
                    return;
                  }
                  markExternal.mutate(selectedAppId, {
                    onSuccess: () => {
                      message.success(t('INTERVIEWS.ALREADY_PLANNED_OK'));
                      onCancel();
                    },
                    onError: (e) => message.error(apiErrorMessage(e, t('COMMON.SAVE_ERROR'))),
                  });
                }}
              >
                {t('INTERVIEWS.ALREADY_PLANNED')}
              </Button>
            )}
            <Button
              className="green-button"
              type="primary"
              loading={propose.isLoading || update.isLoading}
              onClick={submit}
            >
              {isEditing ? t('COMMON.SAVE') : t('INTERVIEWS.PROPOSE')}
            </Button>
          </div>
        </div>
        )
      }
    >
      {/* One Form around both panels. Swapping it in and out with them would
          disconnect the field watches every time the drawer changes panel. */}
      <Form form={form} layout="vertical">
      {showExisting && openInterview ? (
        <div className="existing-panel">
          <div className="existing-title">
            {t(
              openInterview.status !== 'proposed'
                ? 'INTERVIEWS.EXISTING.TITLE_PLANNED'
                : (openInterview.proposedSlots ?? []).length > 1
                ? 'INTERVIEWS.EXISTING.TITLE_PENDING_PLURAL'
                : 'INTERVIEWS.EXISTING.TITLE_PENDING',
            )}
          </div>
          <div className="existing-hint">
            {t(
              openInterview.status !== 'proposed'
                ? 'INTERVIEWS.EXISTING.PLANNED_HINT'
                : (openInterview.proposedSlots ?? []).length > 1
                ? 'INTERVIEWS.EXISTING.PENDING_HINT_PLURAL'
                : 'INTERVIEWS.EXISTING.PENDING_HINT',
            )}
          </div>
          <div className="existing-dates">
            {(openInterview.status === 'proposed'
              ? (openInterview.proposedSlots ?? []).map((slot) => slot.startsAt)
              : [openInterview.scheduledAt]
            )
              .filter(Boolean)
              .map((startsAt) => {
                const text = moment(startsAt as string).format('dddd DD/MM/YYYY HH:mm');
                return (
                  <div className="existing-date" key={startsAt as string}>
                    <Icon icon={['fas', 'calendar']} className="existing-date-icon" />
                    {text.charAt(0).toUpperCase() + text.slice(1)}
                  </div>
                );
              })}
          </div>
          <div className="existing-meta">
            {t(`INTERVIEWS.TYPES.${(openInterview.type ?? 'video').toUpperCase()}`, openInterview.type)}
            {openInterview.durationMinutes ? ` · ${openInterview.durationMinutes} min` : ''}
            {openInterview.location ? ` · ${openInterview.location}` : ''}
          </div>
        </div>
      ) : (
        <>
        {!lockedApp && (
          <FormSelect
            name="appId"
            label={t('INTERVIEWS.FORM.APPLICATION')}
            required
            placeholder={t('INTERVIEWS.FORM.SELECT_APPLICATION')}
            selectProps={{ allowClear: false, optionFilterProp: 'label', optionLabelProp: 'label' }}
          >
            {selectableApplications.map((a) => {
              const name = `${a.candidateDetails.firstName} ${a.candidateDetails.lastName}`;
              return (
                <Select.Option key={a.id} value={a.id} label={`${name} — ${a.jobTitle}`}>
                  <span className="option-row">
                    <span>
                      {name} — {a.jobTitle}
                    </span>
                    {a.stage && <span className="stage-chip">{a.stage.name}</span>}
                  </span>
                </Select.Option>
              );
            })}
          </FormSelect>
        )}

        {!isEditing && !selectedAppId && (
          <Alert className="info-alert" type="warning" showIcon message={t('INTERVIEWS.FORM.SELECT_APP_FIRST')} />
        )}

        {!isEditing && openTrial && (
          <div className="cancel-note">
            <Icon icon={['fas', 'triangle-exclamation']} />
            <span>
              {t(`PIPELINE.MOVE_CANCELS_TRIAL${openTrial.status === 'proposed' ? '_PROPOSAL' : ''}`, {
                name: (fullApp?.candidateDetails?.firstName ?? '').trim() || t('TRIAL.THE_CANDIDATE'),
                date: openTrial.scheduledAt ? moment(openTrial.scheduledAt).format('DD/MM/YYYY HH:mm') : '',
              })}
            </span>
          </div>
        )}

        {(isEditing || !!selectedAppId) && (
          <div className="split">
            {/* Left: what kind of interview, how long, with whom. */}
            <div className="col-form">
              <div className="field">
                <div className="field-label">{t('INTERVIEWS.FORM.TYPE')}</div>
                <Form.Item name="type" noStyle>
                  <input type="hidden" />
                </Form.Item>
                <div className="seg-row">
                  {TYPES.map((tp) => (
                    <button
                      type="button"
                      key={tp}
                      className={`seg${type === tp ? ' is-on' : ''}`}
                      onClick={() => form.setFieldsValue({ type: tp })}
                    >
                      <Icon icon={TYPE_ICON[tp] as never} />
                      {t(INTERVIEW_TYPE_KEY[tp])}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <div className="field-label">{t('INTERVIEWS.FORM.DURATION')}</div>
                <Form.Item name="durationMinutes" noStyle>
                  <input type="hidden" />
                </Form.Item>
                <div className="seg-row">
                  {DURATIONS.map((d) => (
                    <button
                      type="button"
                      key={d}
                      className={`seg${duration === d ? ' is-on' : ''}`}
                      onClick={() => form.setFieldsValue({ durationMinutes: d })}
                    >
                      {t('INTERVIEWS.FORM.MINUTES', { count: d })}
                    </button>
                  ))}
                </div>
              </div>

              {type === 'on_site' && <FormInput name="location" label={t('INTERVIEWS.FORM.LOCATION')} />}
              {type === 'video' && <FormInput name="videoLink" label={t('INTERVIEWS.FORM.VIDEO_LINK')} />}

              <div className="field">
                <div className="field-label">{t('INTERVIEWS.FORM.INTERVIEWERS')}</div>
                <Form.Item name="interviewerIds" noStyle>
                  <input type="hidden" />
                </Form.Item>
                {interviewers.length > 6 && (
                  <SearchInput
                    className="picker-search"
                    placeholder={t('INTERVIEWS.FORM.SEARCH_INTERVIEWER')}
                    value={interviewerSearch}
                    onChange={(e) => setInterviewerSearch(e.target.value)}
                  />
                )}
                <div className="picker-list">
                  {visibleInterviewers.map((iv) => {
                    const on = watchedInterviewers.includes(iv.id);
                    return (
                      <button
                        type="button"
                        key={iv.id}
                        className={`picker-card${on ? ' is-on' : ''}`}
                        onClick={() => toggleInterviewer(iv.id)}
                      >
                        <CandidateAvatar name={iv.name} size={32} />
                        <span className="picker-name">{iv.name}</span>
                        {on && <Icon icon={['fas', 'check']} className="picker-check" />}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className={`picker-card${showOtherInterviewer ? ' is-on' : ''}`}
                    onClick={() => toggleInterviewer(OTHER_INTERVIEWER)}
                  >
                    <span className="picker-name">{t('INTERVIEWS.FORM.OTHER_OPTION')}</span>
                    {showOtherInterviewer && <Icon icon={['fas', 'check']} className="picker-check" />}
                  </button>
                </div>
                {showOtherInterviewer && (
                  <FormInput
                    name="otherInterviewers"
                    placeholder={t('INTERVIEWS.FORM.OTHER_INTERVIEWERS_PLACEHOLDER')}
                  />
                )}
              </div>

              {!isEditing && (
                <FormSelect name="category" label={t('INTERVIEWS.FORM.CATEGORY')} selectProps={{ allowClear: false }}>
                  {CATEGORIES.map((c) => (
                    <Select.Option key={c} value={c}>
                      {t(INTERVIEW_CATEGORY_KEY[c])}
                    </Select.Option>
                  ))}
                </FormSelect>
              )}
            </div>

            {/* Right: the candidate's own constraints and the slots they will pick from. */}
            <div className="col-context">
              {(availability || availabilityGrid.length > 0) && (
                <div className="context-card">
                  <div className="context-title">
                    {t('INTERVIEWS.FORM.DECLARED_AVAILABILITY', { name: candidateFirstName })}
                  </div>
                  {availabilityGrid.length > 0 && (
                    <div className="availability-chips">
                      {AVAILABILITY_WEEKDAYS.filter((day) => availabilityGrid.some((slot) => slot.startsWith(day))).map(
                        (day) => (
                          <span className="availability-chip" key={day}>
                            {t(`PUBLIC.DAYS.${day.toUpperCase()}`)}
                            {' · '}
                            {availabilityGrid
                              .filter((slot) => slot.startsWith(day))
                              .map((slot) => t(`PUBLIC.MOMENTS.${(slot.split('_')[1] ?? '').toUpperCase()}`))
                              .join(' + ')}
                          </span>
                        ),
                      )}
                    </div>
                  )}
                  {availability && <div className="availability-text">{availability}</div>}
                </div>
              )}

              {isEditing ? (
                <div className="field">
                  <div className="field-label">{t('INTERVIEWS.FORM.SCHEDULED_AT')}</div>
                  <div className="full-width-picker">
                    <FormDate name="scheduledAt" required dateProps={datePickerProps} />
                  </div>
                </div>
              ) : (
                <>
                  <div className="field-label">{t('INTERVIEWS.FORM.PROPOSED_SLOTS')}</div>
                  <Form.List name="slots">
                    {(fields, { add, remove }) => (
                      <div className="slot-list">
                        {fields.map((field) => (
                          <div className="slot-row" key={field.key}>
                            <Icon icon={['fas', 'calendar']} className="slot-icon" />
                            {/* No required rule here: an empty message would make
                                validateFields reject silently and the button
                                would appear dead. submit() checks and explains. */}
                            <Form.Item {...field} noStyle>
                              <DatePicker className="slot-picker" {...datePickerProps} />
                            </Form.Item>
                            {fields.length > 1 && (
                              <button type="button" className="slot-remove" onClick={() => remove(field.name)}>
                                <Icon icon={['fas', 'xmark']} />
                              </button>
                            )}
                          </div>
                        ))}
                        <button type="button" className="slot-add" onClick={() => add(suggestSlot())}>
                          <Icon icon={['fas', 'plus']} /> {t('INTERVIEWS.FORM.ADD_SLOT')}
                        </button>
                      </div>
                    )}
                  </Form.List>

                  {/* Says what actually happens next: the candidate picks. Falls
                      back to a nameless phrasing so the sentence never opens on
                      a blank while the application is still loading. */}
                  <div className="context-note">
                    <Icon icon={['fas', 'envelope']} />
                    <span>
                      {candidateFirstName
                        ? t('INTERVIEWS.FORM.CANDIDATE_PICKS', { name: candidateFirstName })
                        : t('INTERVIEWS.FORM.CANDIDATE_PICKS_GENERIC')}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
        </>
      )}
      </Form>
    </DrawerStyled>
  );
};

const DrawerStyled = styled(Drawer)`
  .ant-drawer-body {
    padding: 24px;
    /* Room under the last field so nothing sits against the footer. */
    padding-bottom: 32px;
  }

  .drawer-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }

  .drawer-actions-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .existing-panel {
    padding: 6px 2px 10px;
  }

  .existing-title {
    font-size: 17px;
    font-weight: 700;
    margin-bottom: 6px;
  }

  .existing-hint {
    font-size: 13.5px;
    color: ${rc.textMuted};
    margin-bottom: 14px;
  }

  .existing-dates {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 12px;
  }

  .existing-date {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 14px;
    background: #f6f8fa;
    border: 1px solid ${rc.line};
    border-radius: 12px;
    font-size: 14.5px;
    font-weight: 600;
  }

  .existing-date-icon {
    color: ${rc.textFaint};
  }

  .existing-meta {
    font-size: 13px;
    color: ${rc.textMuted};
  }

  && .green-button {
    background: ${colors.green};
    border-color: ${colors.green};
  }

  .modal-title {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .title-main {
    font-size: 16px;
    font-weight: 600;
    color: ${rc.text};
    line-height: 1.3;
  }

  .title-sub {
    font-size: 12px;
    color: ${rc.textMuted};
    line-height: 1.3;
  }

  .cancel-note {
    display: flex;
    gap: 8px;
    background: #fff4f2;
    border-radius: 10px;
    padding: 12px 14px;
    margin-bottom: 14px;
    font-size: 12px;
    font-weight: 600;
    color: ${colors.red};
  }

  .info-alert {
    margin-bottom: 12px;
  }

  /* Form on the left, the candidate's constraints on the right, as in the design. */
  .split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 0;
  }

  .col-form {
    padding-right: 24px;
  }

  .col-context {
    padding-left: 24px;
    border-left: 1px solid ${rc.line};
  }

  @media (max-width: 860px) {
    .split {
      grid-template-columns: minmax(0, 1fr);
    }

    .col-form {
      padding-right: 0;
    }

    .col-context {
      padding-left: 0;
      border-left: none;
      margin-top: 20px;
    }
  }

  .field {
    margin-bottom: 20px;
  }

  .field-label {
    font-size: 13px;
    font-weight: 600;
    color: ${rc.text};
    margin-bottom: 10px;
  }

  .seg-row {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .seg {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border: 1px solid ${rc.line};
    border-radius: ${rc.radiusMd}px;
    background: ${rc.surface};
    color: ${rc.textMuted};
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;

    &:hover:not(.is-on) {
      background: ${rc.surfaceAlt};
      color: ${rc.text};
    }

    &.is-on {
      /* Same green as the active nav item. */
      background: linear-gradient(135deg, ${colors.green}, #00c464);
      border-color: ${colors.green};
      color: #fff;
    }
  }

  .picker-search {
    margin-bottom: 10px;
  }

  /* Roughly five rows, then it scrolls on its own so the rest of the form stays
     reachable however many people the department has. */
  .picker-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 268px;
    overflow-y: auto;
    padding-right: 4px;
  }

  .picker-card {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 12px;
    border: 1px solid ${rc.line};
    border-radius: ${rc.radiusMd}px;
    background: ${rc.surface};
    cursor: pointer;
    text-align: left;

    &:hover:not(.is-on) {
      background: ${rc.surfaceAlt};
    }

    &.is-on {
      background: ${rc.tint};
      border-color: ${rc.green};
    }
  }

  .picker-name {
    flex: 1;
    font-size: 13px;
    font-weight: 600;
    color: ${rc.text};
  }

  .picker-check {
    color: ${rc.teal};
  }

  .context-card {
    background: ${rc.surfaceAlt};
    border: 1px solid ${rc.line};
    border-radius: ${rc.radiusLg}px;
    padding: 16px 18px;
    margin-bottom: 20px;
  }

  .context-title {
    font-size: 13px;
    font-weight: 600;
    color: ${rc.text};
    margin-bottom: 8px;
  }

  .availability-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 8px;
  }

  .availability-chip {
    font-size: 12px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 999px;
    background: #ecfdf3;
    border: 1px solid #b7ebc9;
    color: #1a7f4b;
  }

  .availability-text {
    font-size: 13px;
    color: ${rc.textMuted};
    white-space: pre-wrap;
  }

  .slot-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .slot-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid ${rc.line};
    border-radius: ${rc.radiusMd}px;
    background: ${rc.surface};
  }

  .slot-icon {
    color: ${rc.textFaint};
  }

  .slot-picker {
    flex: 1;
    border: none;
    background: transparent;
    padding-left: 0;
    box-shadow: none !important;
  }

  .slot-remove,
  .slot-add {
    border: none;
    background: transparent;
    cursor: pointer;
    color: ${rc.textFaint};

    &:hover {
      color: ${rc.text};
    }
  }

  .slot-add {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px;
    border: 1px dashed ${rc.lineStrong};
    border-radius: ${rc.radiusMd}px;
    font-size: 13px;
    font-weight: 600;
    color: ${rc.textMuted};
  }

  .context-note {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-top: 16px;
    padding: 14px 16px;
    border-radius: ${rc.radiusMd}px;
    background: ${rc.tint};
    font-size: 13px;
    color: ${rc.teal};
  }

  .option-row {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
  }

  .stage-chip {
    flex: none;
    padding: 0 8px;
    border-radius: ${rc.radiusPill}px;
    background: ${rc.canvas};
    font-size: 11px;
    line-height: 18px;
    color: ${rc.textMuted};
    white-space: nowrap;
  }

  .full-width-picker {
    .ant-picker {
      width: 100%;
    }
  }
`;

export default ScheduleInterviewModal;
