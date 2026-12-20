import Icon from '@/components/icon/Icon';
import { ApplicationAnswer, ApplicationProfile } from '@/pages/app/team/recruitment/types';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import moment from 'moment';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Chip from '../../Chip';
import ConsentBadge from '../../ConsentBadge';
import SourceTag from '../../SourceTag';
import { LANGUAGE_ALIASES, TabPaneStyled } from './drawerTabShared';

export const OverviewTab: React.FC<{ app: ApplicationProfile }> = ({ app }) => {
  const { t } = useTranslation('recruitment');
  const { candidateDetails: c } = app;

  const answerText = (a: ApplicationAnswer): string | null => {
    if (a.displayValue) return a.displayValue;
    if (a.value == null) return null;
    return Array.isArray(a.value) ? (a.value.length ? a.value.join(', ') : null) : String(a.value);
  };

  const { languageLine, address } = useMemo(() => {
    const localizeLanguage = (v: string): string => {
      const code = LANGUAGE_ALIASES[v.trim().toLowerCase()];
      return code ? t(`LANGUAGES.${code}`) : v;
    };
    const preferredLang = c.languagePreference ? localizeLanguage(c.languagePreference) : null;
    const spokenLangs = Array.from(new Set((c.spokenLanguages ?? []).map(localizeLanguage))).filter(
      (l) => l !== preferredLang,
    );
    return {
      languageLine: [preferredLang && t('DRAWER.LANGUAGE_PREFERRED', { language: preferredLang }), ...spokenLangs]
        .filter(Boolean)
        .join(' · '),
      address: [c.address, [c.zip, c.city].filter(Boolean).join(' '), c.country].filter(Boolean).join(', '),
    };
  }, [
    c.languagePreference,
    c.spokenLanguages,
    c.address,
    c.zip,
    c.city,
    c.country,
    c.dateOfBirth,
    app.interviewAvailability,
    t,
  ]);

  const field = (label: string, value: React.ReactNode) => (
    <div className="field">
      <div className="field-label">{label}</div>
      <div className="field-value">{value}</div>
    </div>
  );

  return (
    <OverviewTabStyled>
      <div className="section">
        <div className="section-heading">{t('DRAWER.FORM_ANSWERS')}</div>
        {app.answers.length === 0 ? (
          <div className="empty-hint">{t('DRAWER.EMPTY.ANSWERS')}</div>
        ) : (
          app.answers.map((a) => (
            <div className="answer-row" key={a.fieldId}>
              <span className="answer-icon">
                <Icon icon={['fas', 'align-left']} />
              </span>
              <span className="answer-text">
                <span className="answer-question">{a.label}</span>
                <span className="answer-value">{answerText(a) || '—'}</span>
              </span>
            </div>
          ))
        )}
      </div>

      <div className="section">
        <div className="section-heading">{t('DRAWER.SECTIONS.CONTACT')}</div>
        <div className="field-grid">
          {field(t('DRAWER.EMAIL'), c.email)}
          {field(t('DRAWER.PHONE'), c.phone || <span className="muted">{t('DRAWER.NOT_PROVIDED')}</span>)}
          {languageLine && field(t('PUBLIC.SPOKEN_LANGUAGES'), languageLine)}
          {field(t('COMMON.SOURCE'), <SourceTag source={app.source} detail={app.sourceDetail} showIcon={false} />)}
          {address && field(t('PUBLIC.ADDRESS'), address)}
          {c.dateOfBirth &&
            moment(c.dateOfBirth).isValid() &&
            field(t('PUBLIC.BIRTHDATE'), moment(c.dateOfBirth).format('L'))}
          {app.interviewAvailability &&
            field(t('PUBLIC.AVAILABILITY'), <span className="pre-wrap">{app.interviewAvailability}</span>)}
        </div>
      </div>

      <div className="section">
        <div className="section-heading">{t('DRAWER.SECTIONS.APPLICATION')}</div>
        <div className="field-grid">
          {app.employmentType &&
            field(
              t('PUBLIC.EMPLOYMENT_TYPE'),
              <Chip>{t(`EMPLOYMENT_TYPE.${app.employmentType.toUpperCase()}`, app.employmentType)}</Chip>,
            )}
          {field(
            t('COMMON.CONSENT'),
            <ConsentBadge processing={c.consentApplicationProcessing} talentPool={c.consentTalentPool} />,
          )}
        </div>
        {app.message && (
          <div className="message-block">
            <div className="field-label">{t('PUBLIC.MESSAGE')}</div>
            <div className="message-quote pre-wrap">{app.message}</div>
          </div>
        )}
      </div>
    </OverviewTabStyled>
  );
};

const OverviewTabStyled = styled(TabPaneStyled)`
  /* The overview splits into separate white cards on the light canvas,
     so the tab's own card shell is dropped. */
  && {
    background: transparent;
    border: none;
    border-radius: 0;
    padding: 0;
  }

  .section {
    background: #ffffff;
    border: 1px solid ${rc.line};
    border-radius: 14px;
    padding: 20px 24px;
    margin-bottom: 16px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .section-heading {
    font-size: 16px;
    font-weight: 800;
    color: ${rc.text};
    margin-bottom: 14px;
  }

  .field-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px 20px;
  }

  .field-label {
    font-size: 13.5px;
    font-weight: 400;
    color: ${rc.textFaint};
    margin-bottom: 3px;
  }

  .field-value {
    font-size: 13.5px;
    font-weight: 700;
    color: ${rc.text};
    word-break: break-word;
  }

  .muted {
    color: ${rc.textFaint};
    font-weight: 400;
  }

  .answer-row {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 10px 0;
    font-size: 13.5px;
  }

  .answer-icon {
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1px solid ${rc.line};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: ${rc.textFaint};
    font-size: 13px;
  }

  .answer-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .answer-question {
    color: ${rc.textFaint};
  }

  .answer-value {
    font-weight: 700;
    color: ${rc.text};
    white-space: pre-wrap;
  }

  .message-block {
    margin-top: 16px;
  }

  .message-quote {
    border-left: 3px solid ${rc.tintStrong};
    padding-left: 12px;
    color: ${rc.textBody};
  }

  .pre-wrap {
    white-space: pre-wrap;
  }
`;
