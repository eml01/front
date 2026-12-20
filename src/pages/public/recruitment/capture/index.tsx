import Icon from '@/components/icon/Icon';
import { Panel } from '@/pages/app/team/recruitment/components';
import JobContentSections from '@/pages/app/team/recruitment/components/JobContent';
import { hasJobContent } from '@/pages/app/team/recruitment/utils/jobContent';
import { NEUTRAL_BRANDING } from '../api';
import { Alert, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import PublicRecruitmentLayout from '../PublicRecruitmentLayout';
import ApplyWizard from '../careers/ApplyWizard';
import CompanyJobHeader from '../careers/CompanyJobHeader';
import { useCaptureApplySubmission } from '../hooks/useApplySubmission';
import { useCapture } from '../hooks/useCapture';
import { usePublicCareersConfig } from '../hooks/usePublicCareersConfig';
import { usePublicJob } from '../hooks/usePublicJobs';
import { useQueryLanguage } from '../hooks/useQueryLanguage';

const CaptureLandingPage: React.FC = () => {
  const { t, i18n } = useTranslation('recruitment');
  const { slug } = useParams<{ slug: string }>();
  const history = useHistory();
  const [applying, setApplying] = useState(false);

  const { capture, loading: captureLoading, notFound } = useCapture(slug);
  const expired = capture?.status === 'expired';

  // The poster outlived its offer: the company page carries the others, and
  // says on arrival why this one is gone.
  useEffect(() => {
    if (expired && capture?.companySlug) {
      history.replace(`/companies/${capture.companySlug}?offer=expired`);
    }
  }, [expired, capture?.companySlug, history]);
  // A printed poster is scanned by whoever walks past it, so the phone's own
  // language decides nothing here: the offer is published in the company's,
  // and the page has to read as one document. The careers page does the same.
  const { config } = usePublicCareersConfig(capture?.departmentId ?? '');
  useQueryLanguage(config?.languageCode ?? undefined);

  const lang = i18n.language.slice(0, 2);
  const { job, loading: jobLoading } = usePublicJob(capture?.jobId ?? '', lang);
  const applySubmission = useCaptureApplySubmission(slug);
  const loading = captureLoading || (!!capture && jobLoading);

  const branding = capture?.branding ?? NEUTRAL_BRANDING;

  if (loading) {
    return (
      <PublicRecruitmentLayout branding={NEUTRAL_BRANDING}>
        <CenteredSpin />
      </PublicRecruitmentLayout>
    );
  }

  // Nothing behind the slug at all, or an expired one whose company we could
  // not name: the plain notice is all there is to say.
  if (notFound || !capture || expired) {
    return (
      <PublicRecruitmentLayout branding={NEUTRAL_BRANDING}>
        <Alert type="info" showIcon message={t('PUBLIC.CAPTURE_UNAVAILABLE')} />
      </PublicRecruitmentLayout>
    );
  }

  const formFields = job && job.formFields.length ? job.formFields : capture.formFields;
  const hasIntro = !!job && hasJobContent(job);

  // Two screens instead of one endless page (painful on mobile): the job
  // description first with an apply CTA, then the wizard alone. A capture
  // without job content goes straight to the wizard.
  if (hasIntro && !applying) {
    return (
      <PublicRecruitmentLayout branding={branding} maxWidth={640}>
        {job && <CompanyJobHeader job={job} style={{ marginBottom: 16 }} />}
        <Panel padding="24px 28px" style={{ marginBottom: 16 }}>
          <JobContentSections
            description={job!.description}
            requirements={job!.requirements}
            responsibilities={job!.responsibilities}
            benefits={job!.benefits}
            conclusion={job!.conclusion}
          />
        </Panel>
        <ApplyBar>
          <ApplyCta
            type="button"
            style={{ background: branding.primaryColor }}
            onClick={() => {
              setApplying(true);
              window.scrollTo({ top: 0 });
            }}
          >
            {t('PUBLIC.APPLY')}
          </ApplyCta>
        </ApplyBar>
      </PublicRecruitmentLayout>
    );
  }

  return (
    <PublicRecruitmentLayout branding={branding} maxWidth={640}>
      {hasIntro && (
        <BackLink
          type="button"
          onClick={() => {
            setApplying(false);
            window.scrollTo({ top: 0 });
          }}
        >
          <Icon icon={['fas', 'arrow-left']} /> {t('JOBS.BACK_TO_JOB')}
        </BackLink>
      )}
      <Panel padding="24px 28px">
        <ApplyWizard
          formFields={formFields}
          employmentTypes={job?.employmentTypes ?? []}
          onSubmit={applySubmission.mutate}
          submitting={applySubmission.isLoading}
        />
      </Panel>
    </PublicRecruitmentLayout>
  );
};

// Pinned to the bottom of the viewport while the description scrolls, with a
// fade so the text slides under it instead of clashing.
const ApplyBar = styled.div`
  position: sticky;
  bottom: 0;
  margin-top: 4px;
  padding: 14px 0 calc(12px + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, rgba(240, 245, 250, 0), #f0f5fa 45%);
`;

const ApplyCta = styled.button`
  display: block;
  width: 100%;
  padding: 15px 20px;
  border: none;
  border-radius: 12px;
  background: var(--brand, #005961);
  color: #ffffff;
  font-size: 16px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
`;

const BackLink = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  padding: 0;
  border: none;
  background: none;
  color: #51657a;
  font-size: 14px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
`;

const CenteredSpin = styled(Spin)`
  display: block;
  margin: 40px auto;
`;

export default CaptureLandingPage;
