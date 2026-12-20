import Icon from '@/components/icon/Icon';
import { Alert, Spin } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { useJobApplySubmission } from '../hooks/useApplySubmission';
import { usePublicCareersConfig } from '../hooks/usePublicCareersConfig';
import { useQueryLanguage } from '../hooks/useQueryLanguage';
import ApplyWizard from './ApplyWizard';
import PublicNotFound from './PublicNotFound';
import { salaryLabel } from '../utils/salaryLabel';
import { usePublicJob } from '../hooks/usePublicJobs';
import { InterFont, brandVars, pageBranding, PublicFooter, PublicShellStyles, PublicTopbar } from './shell';

const CareersApplyPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t, i18n } = useTranslation('recruitment');
  const history = useHistory();
  const location = useLocation();
  const { slug } = useParams<{ slug?: string }>();
  const params = new URLSearchParams(location.search);
  const departmentKey = slug ?? params.get('departmentId') ?? '';
  const basePath = slug ? `/companies/${slug}` : '/careers';
  const jobKey = params.get('job') ?? '';
  // Left in the address by a scanned QR and carried along by every navigation:
  // it is what credits the application to that poster.
  const captureSlug = params.get('src');
  const lang = i18n.language.slice(0, 2);

  const { config, notFound: configNotFound } = usePublicCareersConfig(departmentKey);
  const { job, loading, error } = usePublicJob(jobKey, lang);
  const applySubmission = useJobApplySubmission(job?.id ?? '', captureSlug);

  // Same order as the careers page: the company's own language first, the
  // offer's translation only as a fallback.
  useQueryLanguage(config?.languageCode ?? job?.language?.code);

  const branding = pageBranding(config, job);

  // Navigations carry the full querystring (departmentId, job, lng) so the
  // chosen language survives page changes, and stay on the same base
  // (/careers or /companies/<slug>).
  const backToJob = () => history.push({ pathname: basePath, search: location.search });
  const backToList = () => {
    const next = new URLSearchParams(location.search);
    next.delete('job');
    history.push({ pathname: basePath, search: next.toString() });
  };

  if (!departmentKey || configNotFound) {
    return <PublicNotFound />;
  }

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

  return (
    <ApplyPageRoot className={className} style={brandVars(branding)}>
      <InterFont />
      <PublicTopbar branding={branding} onHome={backToList} />

      <div className="page-inner">
        <div
          className="back-link"
          role="button"
          tabIndex={0}
          onClick={backToJob}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') backToJob();
          }}
        >
          <Icon icon={['fas', 'arrow-left']} className="back-arrow" />
          {t('COMMON.BACK')}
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
              <>
                <div className="card job-summary">
                  <div className="summary-overline">{branding.companyName}</div>
                  <div className="summary-title">{job.title}</div>
                  {metaLine && <div className="summary-meta">{metaLine}</div>}
                </div>
                <ApplyWizard
                  formFields={job.formFields}
                  employmentTypes={job.employmentTypes}
                  onSubmit={applySubmission.mutate}
                  submitting={applySubmission.isLoading}
                  recruiter={job.recruiter}
                  onSeeOtherJobs={backToList}
                />
              </>
            ))
          )}
        </Spin>
      </div>

      <PublicFooter branding={branding} />
    </ApplyPageRoot>
  );
};

const ApplyPageRoot = styled(PublicShellStyles)`
  background: #f6f8fa;

  .public-footer {
    margin-top: 0;
    border-top: none;
  }

  .page-inner {
    max-width: 720px;
    margin: 0 auto;
    padding: 22px clamp(16px, 4vw, 32px) 24px;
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
    padding: clamp(18px, 4vw, 22px) clamp(18px, 4vw, 26px);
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

  .job-summary {
    margin-bottom: 14px;
  }

  .summary-overline {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #98a2b3;
  }

  .summary-title {
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.01em;
    margin-top: 7px;
  }

  .summary-meta {
    font-size: 14px;
    font-weight: 400;
    color: #51657a;
    margin-top: 6px;
  }
`;

export default CareersApplyPage;
