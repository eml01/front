import { PublicCareersConfig } from '@/pages/public/recruitment/api';
import { PublicJob } from '@/pages/public/recruitment/types';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import JobCards from './JobCards';
import { InterFont, LogoTile, brandVars, pageBranding, PublicFooter, PublicShellStyles, PublicTopbar } from './shell';

type Props = {
  config: PublicCareersConfig | null;
  jobs: PublicJob[];
  jobsLoading: boolean;
  onOpenJob: (slug: string) => void;
  className?: string;
};

const JobsListPage: React.FC<Props> = ({ config, jobs, jobsLoading, onOpenJob, className }) => {
  const { t } = useTranslation('recruitment');

  const branding = pageBranding(config, jobs[0] ?? null);
  const openCount = config?.openJobsCount ?? jobs.length;

  const headerMeta = [config?.sector, config?.hqAddress].filter(Boolean).join(' · ');

  return (
    <JobsListRoot className={className} style={brandVars(branding)}>
      <InterFont />
      <PublicTopbar branding={branding} />

      <div className="list-hero">
        <div className="list-hero-inner">
          <div className="list-hero-main">
            <div className="list-identity">
              <span className="logo-tile list-logo">
                <LogoTile branding={branding} size="header" />
              </span>
              <div>
                <div className="list-company">{branding.companyName}</div>
                {headerMeta && <div className="list-company-meta">{headerMeta}</div>}
              </div>
            </div>
            <h1 className="list-title">{t('PUBLIC_COMPANY.OPEN_POSITIONS')}</h1>
            <p className="list-subtitle">
              {t(openCount === 1 ? 'PUBLIC_COMPANY.POSITIONS_TITLE' : 'PUBLIC_COMPANY.POSITIONS_TITLE_plural', {
                count: openCount,
              })}
            </p>
          </div>
        </div>
      </div>

      <div className="list-body">
        <JobCards jobs={jobs} loading={jobsLoading} onOpenJob={onOpenJob} showTeaser={false} />
      </div>

      <PublicFooter branding={branding} />
    </JobsListRoot>
  );
};

const JobsListRoot = styled(PublicShellStyles)`
  .list-hero {
    background: var(--brand-soft);
    border-bottom: 1px solid #e2e7ee;
  }

  .list-hero-inner {
    max-width: 1120px;
    margin: 0 auto;
    padding: clamp(32px, 6vw, 52px) clamp(16px, 4vw, 32px) clamp(30px, 5vw, 44px);
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 26px;
  }

  .list-hero-main {
    flex: 1;
    min-width: 0;
  }

  .list-identity {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 20px;
  }

  .logo-tile.list-logo {
    width: 64px;
    height: 64px;
    border-radius: 18px;
    background: #ffffff;
    color: var(--brand);
    box-shadow: 0 6px 18px rgba(31, 44, 61, 0.1);
  }

  .list-company {
    font-size: 19px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .list-company-meta {
    font-size: 14px;
    font-weight: 400;
    color: #51657a;
    margin-top: 3px;
  }

  .list-title {
    font-size: clamp(27px, 5.5vw, 38px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.15;
    margin: 0;
  }

  .list-subtitle {
    font-size: 16px;
    font-weight: 400;
    line-height: 1.6;
    color: #51657a;
    margin: 10px 0 0;
    max-width: 52ch;
  }

  .list-body {
    max-width: 1120px;
    margin: 0 auto;
    padding: 28px clamp(16px, 4vw, 32px) 0;
    min-height: 30vh;
  }
`;

export default JobsListPage;
