import React, { useMemo } from 'react';
import moment from 'moment';
import { useTranslation } from 'react-i18next';
import type { ColumnsType } from 'antd/es/table';
import { Application } from '@/pages/app/team/recruitment/types';
import { CandidateAvatar, SourceTag, StageTag } from '@/pages/app/team/recruitment/components';

export const usePipelineColumns = (): ColumnsType<Application> => {
  const { t } = useTranslation('recruitment');
  return useMemo<ColumnsType<Application>>(
    () => [
      {
        title: t('CANDIDATES.COL_CANDIDATE'),
        key: 'candidate',
        render: (_: unknown, application: Application) => {
          const { candidateDetails: c } = application;
          return (
            <span className="candidate-cell">
              <CandidateAvatar name={`${c.firstName} ${c.lastName}`} />
              <span className="candidate-name">
                {c.firstName} {c.lastName}
              </span>
            </span>
          );
        },
      },
      { title: t('CANDIDATES.COL_JOB'), key: 'job', render: (_: unknown, a: Application) => a.jobTitle },
      {
        title: t('CANDIDATES.COL_STAGE'),
        key: 'stage',
        render: (_: unknown, application: Application) =>
          application.stage ? (
            <StageTag name={application.stage.name} color={application.stage.color} type={application.stage.type} />
          ) : (
            '—'
          ),
      },
      {
        title: t('CANDIDATES.COL_SOURCE'),
        key: 'source',
        render: (_: unknown, application: Application) => <SourceTag source={application.source} />,
      },
      {
        title: t('CANDIDATES.COL_APPLIED'),
        key: 'applied',
        render: (_: unknown, application: Application) => moment(application.appliedAt).fromNow(),
      },
    ],
    [t],
  );
};
