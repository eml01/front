import React, { useMemo } from 'react';
import moment from 'moment';
import { useTranslation } from 'react-i18next';
import type { ColumnsType } from 'antd/es/table';
import type { JobAnalyticsRow } from '@/pages/app/team/recruitment/types';
import styled from 'styled-components';

const JobName = styled.span`
  font-weight: 600;
`;

type Params = {
  jobTitle: (id: string) => string;
};

export const useAnalyticsColumns = ({ jobTitle }: Params): ColumnsType<JobAnalyticsRow> => {
  const { t } = useTranslation('recruitment');
  return useMemo<ColumnsType<JobAnalyticsRow>>(
    () => [
      {
        title: t('ANALYTICS.COL_JOB'),
        key: 'job',
        render: (_: unknown, r: JobAnalyticsRow) => <JobName>{jobTitle(r.jobId)}</JobName>,
      },
      { title: t('ANALYTICS.COL_APPLICATIONS'), dataIndex: 'applicationsCount', key: 'applicationsCount' },
      { title: t('ANALYTICS.COL_HIRES'), dataIndex: 'hiresCount', key: 'hiresCount' },
      {
        title: t('ANALYTICS.COL_TIME_TO_FILL'),
        key: 'timeToFillDays',
        render: (_: unknown, r: JobAnalyticsRow) =>
          r.timeToFillDays != null ? t('ANALYTICS.DAYS', { days: r.timeToFillDays }) : '—',
      },
      {
        title: t('ANALYTICS.COL_PUBLISHED'),
        key: 'publishedAt',
        render: (_: unknown, r: JobAnalyticsRow) =>
          r.publishedAt ? moment(r.publishedAt).format('DD MMM YYYY') : '—',
      },
    ],
    [t, jobTitle],
  );
};
