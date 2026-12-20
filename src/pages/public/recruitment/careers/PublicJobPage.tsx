import Icon from '@/components/icon/Icon';
import JobContentSections from '@/pages/app/team/recruitment/components/JobContent';
import { hasJobContent } from '@/pages/app/team/recruitment/utils/jobContent';
import { PublicCareersConfig } from '@/pages/public/recruitment/api';
import { PublicJob } from '@/pages/public/recruitment/types';
import { Alert, Spin, message } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { salaryLabel } from '../utils/salaryLabel';
import { InterFont, LogoTile, brandVars, pageBranding, PublicFooter, PublicShellStyles, PublicTopbar } from './shell';

type Props = {
  job: PublicJob | null;
  loading: boolean;
  error: boolean;
  config: PublicCareersConfig | null;
  onBack: () => void;
  onApply: () => void;
  className?: string;
};

const publishedChip = (
  publishedAt: string | null,
  t: (k: string, o?: Record<string, unknown>) => string,
  locale: string,
): string | null => {
  if (!publishedAt) return null;
  const days = Math.floor((Date.now() - new Date(publishedAt).getTime()) / 86400000);
  if (days <= 0) return t('PUBLIC_JOB.PUBLISHED_TODAY');
  if (days <= 30)
    return t(days === 1 ? 'PUBLIC_JOB.PUBLISHED_DAYS_AGO' : 'PUBLIC_JOB.PUBLISHED_DAYS_AGO_plural', { count: days });
  return t('PUBLIC_JOB.PUBLISHED_ON', { date: new Date(publishedAt).toLocaleDateString(locale) });
};

const PublicJobPage: React.FC<Props> = ({ job, loading, error, config, onBack, onApply, className }) => {
  const { t, i18n } = useTranslation('recruitment');
  const locale = i18n.language;

  const branding = pageBranding(config, job);

  const salary = job ? salaryLabel(job) : null;
  const metaLine = job
    ? [
        job.employmentTypes.map((e) => t(`EMPLOYMENT_TYPE.${e.toUpperCase()}`, e)).join(', '),
        salary,
        t(`WORK_MODE.${job.workMode.toUpperCase()}`, job.workMode),
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const chips: string[] = [];
  if (job) {
    job.workMoments.forEach((m) => chips.push(t(`PUBLIC_JOB.MOMENTS.${m.toUpperCase()}`, m)));
    if (job.desiredStartDate) {
      chips.push(t('PUBLIC_JOB.START_DATE', { date: new Date(job.desiredStartDate).toLocaleDateString(locale) }));
    }
    const published = publishedChip(job.publishedAt, t, locale);
    if (published) chips.push(published);
  }

  const shareUrl = window.location.href;
  const shareText = job ? `${job.title} - ${branding.companyName}` : branding.companyName;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      message.success(t('PUBLIC_JOB.LINK_COPIED'));
    } catch {
      message.error(t('COMMON.LOAD_ERROR'));
    }
  };

  return (
    <PublicJobRoot className={className} style={brandVars(branding)}>
      <InterFont />
      <PublicTopbar branding={branding} onHome={onBack} ctaLabel={t('PUBLIC.APPLY')} onCta={onApply} />

      <div className="page-body">
        <div className="page-inner">
          <div
            className="back-link"
            role="button"
            tabIndex={0}
            onClick={onBack}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onBack();
            }}
          >
            <Icon icon={['fas', 'arrow-left']} className="back-arrow" />
            {t('PUBLIC_JOB.ALL_JOBS')}
          </div>

          <Spin spinning={loading}>
            {!loading && (error || !job) ? (
              <Alert type="error" showIcon message={t('COMMON.LOAD_ERROR')} />
            ) : (
              job &&
              (job.status !== 'published' ? (
                <div className="card unavailable">
                  <h2 className="unavailable-title">{t('PUBLIC.JOB_UNAVAILABLE_TITLE')}</h2>
                  <p className="unavailable-text">{t('PUBLIC.JOB_UNAVAILABLE_BODY')}</p>
                </div>
              ) : (
                <div className="detail-layout">
                  <div className="main-col">
                    <div className="card title-card">
                      <div className="title-overline">{branding.companyName}</div>
                      <h1 className="job-title">{job.title}</h1>
                      {metaLine && <div className="job-meta">{metaLine}</div>}
                      {chips.length > 0 && (
                        <div className="chips">
                          {chips.map((c, i) => (
                            <span
                              className={`chip${i === chips.length - 1 && job.publishedAt ? ' brand' : ''}`}
                              key={`${i}-${c}`}
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="card">
                      {hasJobContent(job) ? (
                        <JobContentSections
                          description={job.description}
                          requirements={job.requirements}
                          responsibilities={job.responsibilities}
                          benefits={job.benefits}
                          conclusion={job.conclusion}
                        />
                      ) : (
                        <p className="no-content">{t('JOBS.NO_CONTENT')}</p>
                      )}
                    </div>

                    <div className="card company-card">
                      <span className="logo-tile company">
                        <LogoTile branding={branding} size="header" />
                      </span>
                      <div className="company-text">
                        <div className="company-name">{branding.companyName}</div>
                        {config && (
                          <p className="company-meta">
                            {t(
                              config.openJobsCount === 1
                                ? 'PUBLIC_COMPANY.POSITIONS_CHIP'
                                : 'PUBLIC_COMPANY.POSITIONS_CHIP_plural',
                              { count: config.openJobsCount },
                            )}
                          </p>
                        )}
                      </div>
                      {config?.careersMode === 'company' && (
                        <span
                          className="company-link"
                          role="button"
                          tabIndex={0}
                          onClick={onBack}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') onBack();
                          }}
                        >
                          {t('PUBLIC_JOB.VIEW_COMPANY')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rail">
                    <div className="card facts-card">
                      <div className="fact-row">
                        <span className="fact-label">{t('PUBLIC_JOB.CONTRACT')}</span>
                        <span className="fact-value">
                          {job.employmentTypes.length
                            ? job.employmentTypes.map((e) => t(`EMPLOYMENT_TYPE.${e.toUpperCase()}`, e)).join(', ')
                            : '-'}
                        </span>
                      </div>
                      <div className="fact-row">
                        <span className="fact-label">{t('PUBLIC_JOB.LOCATION')}</span>
                        <span className="fact-value">{t(`WORK_MODE.${job.workMode.toUpperCase()}`, job.workMode)}</span>
                      </div>
                      {job.hoursPerWeek != null && (
                        <div className="fact-row">
                          <span className="fact-label">{t('PUBLIC_JOB.SCHEDULE')}</span>
                          <span className="fact-value">
                            {t('PUBLIC_JOB.HOURS_PER_WEEK', { hours: job.hoursPerWeek })}
                          </span>
                        </div>
                      )}
                      <div className="fact-row last">
                        <span className="fact-label">{t('PUBLIC_JOB.SALARY')}</span>
                        <span className="fact-value">{salary ?? '-'}</span>
                      </div>
                    </div>

                    <button type="button" className="apply-cta" onClick={onApply}>
                      {t('PUBLIC.APPLY')}
                    </button>
                    <div className="apply-hint">{t('PUBLIC_JOB.APPLY_HINT')}</div>

                    <div className="card share-card">
                      <span className="share-label">{t('PUBLIC_JOB.SHARE')}</span>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="WhatsApp"
                      >
                        <Icon icon={['fab', 'whatsapp']} className="share-icon" />
                      </a>
                      <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="LinkedIn"
                      >
                        <Icon icon={['fab', 'linkedin']} className="share-icon" />
                      </a>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={copyLink}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') copyLink();
                        }}
                      >
                        <Icon icon={['fas', 'link']} className="share-icon" />
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </Spin>
        </div>
      </div>

      <PublicFooter branding={branding} />

      {job && !error && (
        <div className="mobile-apply-bar">
          <button type="button" className="apply-cta" onClick={onApply}>
            {t('PUBLIC.APPLY')}
          </button>
        </div>
      )}
    </PublicJobRoot>
  );
};

const PublicJobRoot = styled(PublicShellStyles)`
  background: #f6f8fa;

  /* Pinned apply bar for phones: the rail's CTA ends up far below the fold
     once the layout stacks, so keep a reachable one over the viewport bottom. */
  .mobile-apply-bar {
    display: none;
  }

  @media (max-width: 900px) {
    padding-bottom: 88px;

    .mobile-apply-bar {
      display: block;
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 40;
      padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
      background: linear-gradient(180deg, rgba(246, 248, 250, 0), #f6f8fa 40%);
    }

    .mobile-apply-bar .apply-cta {
      display: block;
      width: 100%;
    }
  }

  .public-footer {
    margin-top: 0;
    border-top: none;
  }

  .page-body {
    padding-bottom: 24px;
  }

  .page-inner {
    max-width: 1120px;
    margin: 0 auto;
    padding: 22px clamp(16px, 4vw, 32px) 0;
  }

  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    font-size: 14px;
    font-weight: 600;
    color: #51657a;
    cursor: pointer;
    margin-bottom: 18px;
  }

  .back-arrow {
    font-size: 11px;
  }

  .card {
    background: #ffffff;
    border-radius: 20px;
    padding: clamp(20px, 4vw, 28px) clamp(18px, 4vw, 30px);
  }

  .unavailable {
    text-align: center;
    max-width: 520px;
    margin: 24px auto;
  }

  .unavailable-title {
    font-size: 18px;
    font-weight: 600;
    margin: 0 0 8px;
  }

  .unavailable-text {
    color: #51657a;
    font-weight: 400;
    margin: 0;
  }

  .detail-layout {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    align-items: flex-start;
  }

  .main-col {
    flex: 1 1 460px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .title-overline {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #98a2b3;
  }

  .job-title {
    font-size: clamp(25px, 5.5vw, 34px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.15;
    margin: 10px 0 0;
  }

  .job-meta {
    font-size: 15px;
    font-weight: 400;
    color: #51657a;
    margin-top: 10px;
  }

  .chips {
    display: flex;
    gap: 8px;
    margin-top: 18px;
    flex-wrap: wrap;
  }

  .chip {
    font-size: 12px;
    font-weight: 500;
    padding: 7px 12px;
    border-radius: 999px;
    background: #f6f8fa;
    color: #51657a;

    &.brand {
      background: var(--brand-soft);
      color: var(--brand);
    }
  }

  .no-content {
    color: #51657a;
    font-weight: 400;
    margin: 0;
  }

  .company-card {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 18px;
    padding: clamp(18px, 4vw, 24px) clamp(18px, 4vw, 30px);
  }

  .logo-tile.company {
    width: 52px;
    height: 52px;
    border-radius: 15px;
  }

  .company-text {
    flex: 1;
    min-width: 160px;
  }

  .company-name {
    font-size: 16px;
    font-weight: 600;
  }

  .company-meta {
    font-size: 14px;
    font-weight: 400;
    color: #51657a;
    margin: 5px 0 0;
  }

  .company-link {
    font-size: 14px;
    font-weight: 600;
    color: var(--brand);
    cursor: pointer;
    flex: none;
  }

  .rail {
    flex: 0 1 340px;
    min-width: 280px;
    position: sticky;
    top: 80px;
    display: flex;
    flex-direction: column;
    gap: 12px;

    @media (max-width: 900px) {
      flex: 1 1 100%;
      position: static;
    }
  }

  .facts-card {
    padding: 20px clamp(18px, 4vw, 24px);
  }

  .fact-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 13px 0;
    border-bottom: 1px solid #e2e7ee;

    &:first-child {
      padding-top: 0;
    }

    &.last {
      border-bottom: none;
      padding-bottom: 0;
    }
  }

  .fact-label {
    font-size: 14px;
    font-weight: 400;
    color: #51657a;
  }

  .fact-value {
    font-size: 14px;
    font-weight: 600;
    text-align: right;
  }

  .apply-cta {
    padding: 16px;
    border: none;
    border-radius: 14px;
    background: var(--brand);
    color: #ffffff;
    font-size: 16px;
    font-weight: 600;
    font-family: inherit;
    text-align: center;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(31, 44, 61, 0.18);
  }

  .apply-hint {
    text-align: center;
    font-size: 13px;
    font-weight: 400;
    color: #51657a;
  }

  .share-card {
    padding: 18px clamp(18px, 4vw, 24px);
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .share-label {
    font-size: 13px;
    font-weight: 500;
    color: #51657a;
    flex: 1;
  }

  .share-icon {
    font-size: 15px;
    color: #51657a;
    cursor: pointer;

    &:hover {
      color: var(--brand);
    }
  }
`;

export default PublicJobPage;
