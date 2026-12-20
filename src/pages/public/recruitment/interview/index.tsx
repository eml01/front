import Icon from '@/components/icon/Icon';
import { apiErrorMessage } from '@/pages/app/team/recruitment/utils';
import { CalendarEvent } from '@/pages/app/team/recruitment/types';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, Button, Spin, message } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';
import {
  confirmInterviewSlot,
  getInterviewIntake,
  getPublicCareersConfig,
  PublicCareersConfig,
} from '../api';
import { InterviewConfirmation, InterviewIntakeView } from '../types';
import { brandVars, InterFont, pageBranding, PublicFooter, PublicShellStyles, PublicTopbar } from '../careers/shell';
import { useQueryLanguage } from '../hooks/useQueryLanguage';
import IntakeConfirmation from './IntakeConfirmation';

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// The candidate lands here straight from the invitation email: a short
// congratulation, the interview context (video link, exact address or phone),
// the proposed date(s), one confirm button. No form.
const InterviewFormPage: React.FC<{ className?: string }> = ({ className }) => {
  useQueryLanguage();
  const { t, i18n } = useTranslation('recruitment');
  const { publicToken } = useParams<{ publicToken: string }>();

  const [intake, setIntake] = useState<InterviewIntakeView | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [confirmation, setConfirmation] = useState<InterviewConfirmation | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [config, setConfig] = useState<PublicCareersConfig | null>(null);

  const applyLocale = async (lng: string | null) => {
    const hasLngOverride = new URLSearchParams(window.location.search).has('lng');
    if (!hasLngOverride && lng && ['en', 'fr', 'nl', 'es'].includes(lng) && i18n.language !== lng) {
      try {
        await i18n.loadLanguages(lng);
        await i18n.changeLanguage(lng);
      } catch {
      }
    }
  };

  const intakeQuery = useQuery({
    queryKey: ['interview-intake', publicToken],
    queryFn: () => getInterviewIntake(publicToken),
    enabled: !!publicToken,
    staleTime: Infinity,
    cacheTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    onSuccess: (data) => {
      setIntake(data);
      applyLocale(data.languageCode);
      if (data.proposedSlots.length === 1) setSelectedSlot(data.proposedSlots[0].id);
    },
    onError: () => setNotFound(true),
  });

  useEffect(() => {
    let cancelled = false;
    if (!intake?.departmentId) return undefined;
    getPublicCareersConfig(intake.departmentId)
      .then((cfg) => {
        if (!cancelled) setConfig(cfg);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [intake?.departmentId]);

  const confirm = useMutation({
    mutationFn: (slotId: string) => confirmInterviewSlot(publicToken, slotId),
    onSuccess: setConfirmation,
    onError: (e) => message.error(apiErrorMessage(e, t('INTERVIEW_FORM.SUBMIT_ERROR'))),
  });

  const submit = () => {
    if (!selectedSlot) {
      message.error(t('INTERVIEW_FORM.SLOT_REQUIRED'));
      return;
    }
    confirm.mutate(selectedSlot);
  };

  const branding = pageBranding(config);
  const loading = (intakeQuery.isLoading && intakeQuery.isFetching) || confirm.isLoading;

  const calendarEvent: CalendarEvent | null = confirmation
    ? {
        title: t('INTERVIEW_FORM.CALENDAR_TITLE', { job: confirmation.jobTitle, company: confirmation.company }),
        start: moment(confirmation.scheduledAt),
        end: moment(confirmation.endsAt),
        location: confirmation.location ?? confirmation.videoLink ?? undefined,
      }
    : null;

  const typeKey = intake?.type === 'video' ? 'VIDEO' : intake?.type === 'phone' ? 'PHONE' : 'ONSITE';

  const body = () => {
    if (notFound) return <Alert type="error" showIcon message={t('INTERVIEW_FORM.NOT_FOUND')} />;

    if (confirmation && calendarEvent) {
      return <IntakeConfirmation confirmation={confirmation} calendarEvent={calendarEvent} publicToken={publicToken} />;
    }

    if (!intake) return null;

    if (intake.alreadyConfirmed) {
      return <Alert type="success" showIcon message={t('INTERVIEW_CONFIRM.ALREADY_CONFIRMED')} />;
    }

    const single = intake.proposedSlots.length === 1;

    return (
      <>
        <div className="congrats-emoji">🎉</div>
        <h1 className="congrats-title">
          {t('INTERVIEW_CONFIRM.CONGRATS_TITLE', { name: intake.prefill.firstName || '' }).trim()}
        </h1>
        <p className="congrats-body">{t('INTERVIEW_CONFIRM.CONGRATS_BODY', { job: intake.jobTitle ?? '' })}</p>

        <div className="type-card">
          <div className="type-head">
            <Icon
              icon={['fas', intake.type === 'video' ? 'video' : intake.type === 'phone' ? 'phone' : 'location-dot']}
              className="type-icon"
            />
            <span className="type-title">
              {t(`INTERVIEW_CONFIRM.TYPE_${typeKey}`, { duration: intake.durationMinutes })}
            </span>
          </div>
          {intake.type === 'on_site' && intake.location && <div className="type-detail">{intake.location}</div>}
          {intake.type === 'video' && intake.videoLink && (
            <a className="type-detail type-link" href={intake.videoLink} target="_blank" rel="noreferrer">
              {intake.videoLink}
            </a>
          )}
          {intake.type === 'phone' && <div className="type-detail">{t('INTERVIEW_CONFIRM.PHONE_DETAIL')}</div>}
        </div>

        {single ? (
          <div className="single-slot">
            {capitalize(moment(intake.proposedSlots[0].startsAt).format('dddd DD/MM/YYYY'))}
            {' · '}
            {moment(intake.proposedSlots[0].startsAt).format('HH:mm')}
          </div>
        ) : (
          <>
            <div className="pick-hint">{t('INTERVIEW_CONFIRM.PICK_HINT')}</div>
            <div className="slot-list">
              {intake.proposedSlots.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  className={`slot-option${selectedSlot === s.id ? ' selected' : ''}`}
                  onClick={() => setSelectedSlot(s.id)}
                >
                  <span className="slot-date">
                    {capitalize(moment(s.startsAt).format('dddd DD/MM/YYYY'))}
                    {' · '}
                    {moment(s.startsAt).format('HH:mm')}
                  </span>
                  {selectedSlot === s.id && <Icon icon={['fas', 'circle-check']} className="slot-check" />}
                </button>
              ))}
            </div>
          </>
        )}

        <Button className="cta" type="primary" size="large" block loading={confirm.isLoading} onClick={submit}>
          {single ? t('INTERVIEW_CONFIRM.CONFIRM_SINGLE') : t('INTERVIEW_CONFIRM.CONFIRM_PICKED')}
        </Button>
      </>
    );
  };

  return (
    <PublicShellStyles className={className} style={brandVars(branding)}>
      <InterFont />
      <PublicTopbar branding={branding} />
      <div className="page-body">
        <div className="intake-inner">
          <div className="card">
            <Spin spinning={loading}>{body()}</Spin>
          </div>
        </div>
      </div>
      <PublicFooter branding={branding} />
    </PublicShellStyles>
  );
};

const InterviewFormPageStyled = styled(InterviewFormPage)`
  .page-body {
    padding: 24px 16px 40px;
    min-height: 60vh;
  }

  .intake-inner {
    max-width: 640px;
    margin: 0 auto;
  }

  .card {
    background: #ffffff;
    border: 1px solid #e2e7ee;
    border-radius: 16px;
    padding: 28px 24px;
  }

  .congrats-emoji {
    font-size: 34px;
    margin-bottom: 6px;
  }

  .congrats-title {
    font-size: 24px;
    font-weight: 700;
    line-height: 1.25;
    margin: 0 0 8px;
  }

  .congrats-body {
    font-size: 15px;
    line-height: 1.55;
    color: #51657a;
    margin-bottom: 18px;
  }

  .type-card {
    background: #f6f8fa;
    border: 1px solid #e2e7ee;
    border-radius: 12px;
    padding: 14px 16px;
    margin-bottom: 18px;
  }

  .type-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .type-icon {
    color: var(--brand, #005961);
    font-size: 16px;
  }

  .type-title {
    font-size: 14.5px;
    font-weight: 700;
  }

  .type-detail {
    margin-top: 8px;
    font-size: 14px;
    color: #51657a;
    word-break: break-all;
  }

  .type-link {
    color: var(--brand, #005961);
    font-weight: 600;
    display: inline-block;
  }

  .single-slot {
    background: #ecfdf3;
    border: 1px solid #b7ebc9;
    border-radius: 12px;
    padding: 16px;
    font-size: 17px;
    font-weight: 700;
    color: #1a7f4b;
    text-align: center;
    margin-bottom: 18px;
  }

  .pick-hint {
    font-size: 13.5px;
    font-weight: 600;
    margin-bottom: 10px;
  }

  .slot-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 18px;
  }

  .slot-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    padding: 14px 16px;
    border: 1.5px solid #e2e7ee;
    border-radius: 12px;
    background: #ffffff;
    font-size: 15px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    text-align: left;

    &.selected {
      border-color: #1a7f4b;
      background: #ecfdf3;
      color: #1a7f4b;
    }
  }

  .slot-check {
    color: #1a7f4b;
    font-size: 18px;
    flex: none;
  }

  .cta {
    height: 48px;
    border-radius: 12px;
    font-weight: 700;
  }
`;

export default InterviewFormPageStyled;
