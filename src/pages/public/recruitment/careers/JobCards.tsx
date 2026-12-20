import Icon from '@/components/icon/Icon';
import { toPlainText } from '@/pages/app/team/recruitment/utils';
import { PublicJob } from '@/pages/public/recruitment/types';
import { Spin } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { salaryLabel } from '../utils/salaryLabel';

type Props = {
  jobs: PublicJob[];
  loading: boolean;
  // Called with the job id: stable across languages and title edits, unlike
  // the per-translation slug.
  onOpenJob: (id: string) => void;
  showTeaser?: boolean;
};

const JobCards: React.FC<Props> = ({ jobs, loading, onOpenJob, showTeaser = true }) => {
  const { t } = useTranslation('recruitment');

  return (
    <Spin spinning={loading}>
      <div className="job-list">
        {jobs.map((job) => {
          const salary = salaryLabel(job);
          const meta = [
            job.employmentTypes.map((e) => t(`EMPLOYMENT_TYPE.${e.toUpperCase()}`, e)).join(', '),
            salary,
            t(`WORK_MODE.${job.workMode.toUpperCase()}`, job.workMode),
          ]
            .filter(Boolean)
            .join(' · ');
          const teaser = showTeaser ? toPlainText(job.description ?? '').slice(0, 160) : '';
          return (
            <div
              className="job-card"
              key={job.id}
              role="button"
              tabIndex={0}
              onClick={() => onOpenJob(job.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenJob(job.id);
                }
              }}
            >
              <div className="job-card-body">
                <div className="job-card-title">{job.title}</div>
                <div className="job-card-meta">{meta}</div>
                {teaser && <p className="job-card-teaser">{teaser}</p>}
              </div>
              <div className="job-card-cta">
                {t('PUBLIC_COMPANY.VIEW_JOB')}
                <Icon icon={['fas', 'arrow-right']} className="job-card-arrow" />
              </div>
            </div>
          );
        })}
        {!loading && jobs.length === 0 && <div className="no-jobs">{t('PUBLIC.NO_JOBS')}</div>}
      </div>
    </Spin>
  );
};

export default JobCards;
