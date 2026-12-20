import Icon from '@/components/icon/Icon';
import { PublicCareersConfig } from '@/pages/public/recruitment/api';
import { PublicJob } from '@/pages/public/recruitment/types';
import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import JobCards from './JobCards';
import { InterFont, LogoTile, brandVars, pageBranding, PublicFooter, PublicShellStyles, PublicTopbar } from './shell';

type Props = {
  config: PublicCareersConfig;
  jobs: PublicJob[];
  jobsLoading: boolean;
  onOpenJob: (slug: string) => void;
  className?: string;
};

const CompanyPage: React.FC<Props> = ({ config, jobs, jobsLoading, onOpenJob, className }) => {
  const { t } = useTranslation('recruitment');
  const offersRef = useRef<HTMLDivElement>(null);

  const branding = pageBranding(config);
  const companyName = branding.companyName;

  const scrollToOffers = () => {
    const el = offersRef.current;
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: 'smooth' });
  };

  const metaParts = [
    config.sector,
    config.hqAddress,
    config.foundedYear ? t('PUBLIC_COMPANY.SINCE', { year: config.foundedYear }) : null,
  ].filter(Boolean);

  const aboutParagraphs = (config.about ?? '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <CompanyPageRoot className={className} style={brandVars(branding)}>
      <InterFont />

      <PublicTopbar branding={branding} ctaLabel={t('PUBLIC_COMPANY.VIEW_JOBS')} onCta={scrollToOffers} />

      <div className="hero" style={config.heroUrl ? { backgroundImage: `url(${config.heroUrl})` } : undefined}>
        <div className="hero-overlay" />
        <div className="hero-content">
          <span className="logo-tile size-hero">
            <LogoTile branding={branding} size="hero" />
          </span>
          <div className="hero-overline">{t('PUBLIC_COMPANY.HIRING')}</div>
          <h1 className="hero-title">
            {config.tagline || t('PUBLIC_COMPANY.DEFAULT_TITLE', { company: companyName })}
          </h1>
        </div>
      </div>

      <div className="identity-wrap">
        <div className="identity-card">
          <div className="identity-text">
            <div className="identity-name">{companyName}</div>
            {metaParts.length > 0 && <div className="identity-meta">{metaParts.join(' · ')}</div>}
          </div>
          <div className="identity-chips">
            <span
              className="chip brand"
              role="button"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={scrollToOffers}
              onKeyDown={(e) => e.key === 'Enter' && scrollToOffers()}
            >
              <Icon icon={['fas', 'circle-check']} className="chip-icon" />
              {t(
                config.openJobsCount === 1 ? 'PUBLIC_COMPANY.POSITIONS_CHIP' : 'PUBLIC_COMPANY.POSITIONS_CHIP_plural',
                { count: config.openJobsCount },
              )}
            </span>
            {config.websiteUrl && (
              <a className="chip link" href={config.websiteUrl} target="_blank" rel="noreferrer">
                <Icon icon={['fas', 'globe']} className="chip-icon" />
                {t('PUBLIC_COMPANY.WEBSITE')}
              </a>
            )}
            {config.linkedinUrl && (
              <a className="chip link" href={config.linkedinUrl} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            )}
          </div>
        </div>
      </div>

      {aboutParagraphs.length > 0 && (
        <div className="section">
          <div className="overline">{t('PUBLIC_COMPANY.ABOUT')}</div>
          <div className="about-text">
            {aboutParagraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      )}

      <div className="section" ref={offersRef}>
        <div className="overline">{t('PUBLIC_COMPANY.OPEN_POSITIONS')}</div>
        <h2 className="section-title">
          {t(config.openJobsCount === 1 ? 'PUBLIC_COMPANY.POSITIONS_TITLE' : 'PUBLIC_COMPANY.POSITIONS_TITLE_plural', {
            count: config.openJobsCount,
          })}
        </h2>
        <JobCards jobs={jobs} loading={jobsLoading} onOpenJob={onOpenJob} />
      </div>

      <PublicFooter branding={branding} />
    </CompanyPageRoot>
  );
};

const CompanyPageRoot = styled(PublicShellStyles)`
  .hero {
    position: relative;
    overflow: hidden;
    background: var(--brand-dark) center / cover no-repeat;
    min-height: clamp(340px, 52vw, 480px);
    display: flex;
    align-items: center;
  }

  .hero-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(31, 44, 61, 0.58), rgba(31, 44, 61, 0.34) 40%, rgba(31, 44, 61, 0.66));
  }

  .hero-content {
    position: relative;
    max-width: 1120px;
    margin: 0 auto;
    padding: clamp(40px, 10vw, 72px) clamp(16px, 4vw, 32px);
    width: 100%;
  }

  .hero-overline {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--accent);
    margin-bottom: 14px;
  }

  .hero-title {
    font-size: clamp(30px, 7vw, 52px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.1;
    color: #ffffff;
    max-width: 20ch;
    margin: 0;
  }

  .identity-wrap {
    max-width: 1120px;
    margin: clamp(-56px, -6vw, -32px) auto 0;
    padding: 0 clamp(16px, 4vw, 32px);
    position: relative;
    z-index: 2;
  }

  .identity-card {
    background: #ffffff;
    border-radius: 24px;
    box-shadow: 0 12px 32px rgba(31, 44, 61, 0.12);
    padding: clamp(18px, 4vw, 24px) clamp(18px, 4vw, 28px);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 18px;
  }

  .identity-text {
    flex: 1;
    min-width: 200px;
  }

  .identity-name {
    font-size: clamp(19px, 3vw, 22px);
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .identity-meta {
    font-size: 14px;
    font-weight: 400;
    color: #51657a;
    margin-top: 5px;
  }

  .identity-chips {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .chip {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 13px;
    font-weight: 500;
    padding: 9px 14px;
    border-radius: 999px;
    background: #f6f8fa;
    color: #51657a;

    &.brand {
      background: var(--brand-soft);
      color: var(--brand);
    }

    &.link:hover {
      color: var(--brand);
    }
  }

  .chip-icon {
    font-size: 12px;
  }

  .section {
    max-width: 1120px;
    margin: 0 auto;
    padding: clamp(40px, 7vw, 64px) clamp(16px, 4vw, 32px) 0;
  }

  .overline {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--brand);
    margin-bottom: 14px;
  }

  .about-text {
    display: flex;
    flex-direction: column;
    gap: 16px;
    font-size: 16px;
    font-weight: 400;
    line-height: 1.65;
    color: #51657a;
    max-width: 66ch;

    p {
      margin: 0;
    }
  }

  .section-title {
    font-size: clamp(24px, 4.4vw, 32px);
    font-weight: 600;
    letter-spacing: -0.02em;
    margin: 0 0 20px;
  }
`;

export default CompanyPage;
