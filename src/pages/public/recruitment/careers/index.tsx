import { Alert, Modal, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation, useParams } from 'react-router-dom';
import PublicRecruitmentLayout from '../PublicRecruitmentLayout';
import { useQueryLanguage } from '../hooks/useQueryLanguage';
import CompanyPage from './CompanyPage';
import JobsListPage from './JobsListPage';
import PublicJobPage from './PublicJobPage';
import PublicNotFound from './PublicNotFound';
import { jobBranding } from '../utils/jobBranding';
import { companyPageTitle, usePageIdentity } from '../hooks/usePageIdentity';
import { usePublicCareersConfig } from '../hooks/usePublicCareersConfig';
import { useCapture } from '../hooks/useCapture';
import { usePublicJob, usePublicJobs } from '../hooks/usePublicJobs';

const CareersPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t, i18n } = useTranslation('recruitment');
  const history = useHistory();
  const location = useLocation();
  const { slug } = useParams<{ slug?: string }>();
  const params = new URLSearchParams(location.search);
  // Two URL shapes serve the same page: /careers?departmentId=<id> and the
  // branded /companies/<slug> (department shortcode or careers subdomain,
  // proxied under shyfter.com). Every internal navigation stays on its base.
  const departmentKey = slug ?? params.get('departmentId') ?? '';
  const basePath = slug ? `/companies/${slug}` : '/careers';
  const applyPath = slug ? `/companies/${slug}/apply` : '/careers/apply';
  // Job id (stable across languages and renames); legacy slug links still
  // resolve because the show endpoint accepts either.
  const jobParam = params.get('job') ?? '';
  // The capture point a printed QR code came from, and the flag the capture
  // page sets when it sends an out-of-date poster back here.
  const srcParam = params.get('src') ?? '';
  const lang = i18n.language.slice(0, 2);

  const { config, loading: configLoading, notFound: configNotFound } = usePublicCareersConfig(departmentKey);
  const { jobs, loading, error } = usePublicJobs(departmentKey, lang);
  const [selectedJob, setSelectedJob] = useState<string | null>(null);

  useEffect(() => {
    if (jobParam) setSelectedJob(jobParam);
  }, [jobParam]);

  // Opening a job keeps the company page's scroll position (same route, only
  // the query string changes) — land the reader at the top of the offer.
  useEffect(() => {
    if (selectedJob) window.scrollTo({ top: 0, left: 0 });
  }, [selectedJob]);

  const {
    job: detail,
    loading: detailLoading,
    error: detailError,
    notFound: detailGone,
  } = usePublicJob(selectedJob ?? '', lang);

  // A poster survives the offer it advertises. Whether the QR was switched
  // off, or the job behind it closed, the visitor lands on the company page
  // and is told why, instead of reading a job that cannot be applied to.
  const { capture, notFound: captureGone } = useCapture(srcParam);
  const [offerGone, setOfferGone] = useState(params.get('offer') === 'expired');

  const forgetOffer = () => {
    setSelectedJob(null);
    const next = new URLSearchParams(location.search);
    ['job', 'src', 'offer'].forEach((key) => next.delete(key));
    history.replace({ pathname: basePath, search: next.toString() });
  };

  useEffect(() => {
    // A capture point that no longer resolves at all is a QR that was deleted:
    // same story for the visitor as one switched off.
    if (detailGone || captureGone || capture?.status === 'expired' || params.get('offer') === 'expired') {
      setOfferGone(true);
      forgetOffer();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailGone, captureGone, capture?.status, location.search]);

  // Without ?lng the page opens in the account's language; the job's own
  // translation language only decides when the account has none.
  useQueryLanguage(config?.languageCode ?? detail?.language?.code ?? jobs[0]?.language?.code);

  // An offer names itself, the company page names the company, and both
  // wear the company's logo rather than ours.
  usePageIdentity(
    detail?.title ? `${detail.title} - ${config?.companyName ?? ''}`.replace(/ - $/, '') : companyPageTitle(config?.companyName, config?.tagline),
    config?.logoUrl,
  );

  const openJob = (id: string) => {
    setSelectedJob(id);
    const next = new URLSearchParams(location.search);
    next.set('job', id);
    history.replace({ pathname: basePath, search: next.toString() });
  };

  const backToList = () => {
    setSelectedJob(null);
    const next = new URLSearchParams(location.search);
    next.delete('job');
    history.replace({ pathname: basePath, search: next.toString() });
  };

  const goneModal = (
    <Modal
      visible={offerGone}
      onCancel={() => setOfferGone(false)}
      onOk={() => setOfferGone(false)}
      okText={t('PUBLIC.OFFER_GONE_OK')}
      cancelButtonProps={{ style: { display: 'none' } }}
      title={t('PUBLIC.OFFER_GONE_TITLE')}
      zIndex={1100}
    >
      {config?.companyName
        ? t('PUBLIC.OFFER_GONE_BODY', { company: config.companyName })
        : t('PUBLIC.OFFER_GONE_BODY_PLAIN')}
    </Modal>
  );

  if (!departmentKey || configNotFound) {
    return <PublicNotFound />;
  }

  if (selectedJob) {
    const goApply = () => {
      const next = new URLSearchParams(location.search);
      next.set('job', selectedJob);
      history.push({ pathname: applyPath, search: next.toString() });
    };

    return (
      <PublicJobPage
        job={detail}
        loading={detailLoading}
        error={detailError}
        config={config}
        onBack={backToList}
        onApply={goApply}
      />
    );
  }

  if (configLoading) {
    return (
      <div className="config-loading" style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <Spin />
      </div>
    );
  }

  if (error) {
    return (
      <PublicRecruitmentLayout branding={jobBranding(null)} maxWidth={1040} className={className}>
        <Alert type="error" showIcon message={t('COMMON.LOAD_ERROR')} />
      </PublicRecruitmentLayout>
    );
  }

  if (config?.careersMode === 'company') {
    return (
      <>
        <CompanyPage config={config} jobs={jobs} jobsLoading={loading} onOpenJob={openJob} />
        {goneModal}
      </>
    );
  }

  return (
    <>
      <JobsListPage config={config} jobs={jobs} jobsLoading={loading} onOpenJob={openJob} />
      {goneModal}
    </>
  );
};

export default CareersPage;
