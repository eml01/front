import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import type { ColumnsType } from 'antd/es/table';
import { Application } from '@/pages/app/team/recruitment/types';
import { CandidateAvatar, SourceTag, StageTag } from '@/pages/app/team/recruitment/components';

export const useApplicantColumns = (): ColumnsType<Application> => {
  const { t } = useTranslation('recruitment');
  return useMemo<ColumnsType<Application>>(
    () => [
      {
        title: t('CANDIDATES.COL_CANDIDATE'),
        key: 'candidate',
        render: (_: unknown, a: Application) => (
          <span className="candidate-cell">
            <CandidateAvatar name={`${a.candidateDetails.firstName} ${a.candidateDetails.lastName}`} />
            <span className="candidate-name">
              {a.candidateDetails.firstName} {a.candidateDetails.lastName}
            </span>
          </span>
        ),
      },
      {
        title: t('CANDIDATES.COL_STAGE'),
        key: 'stage',
        render: (_: unknown, a: Application) =>
          a.stage ? <StageTag name={a.stage.name} color={a.stage.color} type={a.stage.type} /> : '—',
      },
      {
        title: t('CANDIDATES.COL_SOURCE'),
        key: 'source',
        render: (_: unknown, a: Application) => <SourceTag source={a.source} />,
      },
      {
        title: t('CANDIDATES.COL_APPLIED'),
        key: 'applied',
        render: (_: unknown, a: Application) => moment(a.appliedAt).fromNow(),
      },
    ],
    [t],
  );
};
