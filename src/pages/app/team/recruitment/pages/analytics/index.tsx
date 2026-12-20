import { useJobAnalytics } from '@/pages/app/team/recruitment/hooks/useAnalytics';
import { useJobs } from '@/pages/app/team/recruitment/hooks/useJobs';
import { EmptyState, KpiCard, Panel } from '@/pages/app/team/recruitment/components';
import { CHART_OPTS } from '@/pages/app/team/recruitment/utils/charts';
import colors from '@/styles/colors';
import { Alert, DatePicker, Spin, Table, message } from 'antd';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useAnalyticsColumns } from './hooks/use-analytics-columns';

const DATE_FMT = 'YYYY-MM-DD';

const AnalyticsPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const [dateFrom, setDateFrom] = useState<string | undefined>();
  const [dateTo, setDateTo] = useState<string | undefined>();

  const { data: rows, isLoading, isError } = useJobAnalytics({ dateFrom, dateTo });
  const { data: jobsData, isError: jobsError } = useJobs({ perPage: 100 });
  const jobTitle = useCallback((id: string) => jobsData?.jobs.find((j) => j.id === id)?.title ?? id, [jobsData]);

  useEffect(() => {
    if (jobsError) message.error(t('COMMON.LOAD_ERROR'));
  }, [jobsError, t]);

  const analytics = rows ?? [];
  const totals = useMemo(() => {
    const applications = analytics.reduce((s, r) => s + r.applicationsCount, 0);
    const hires = analytics.reduce((s, r) => s + r.hiresCount, 0);
    const filled = analytics.filter((r) => r.timeToFillDays != null);
    const avgFill = filled.length
      ? Math.round(filled.reduce((s, r) => s + (r.timeToFillDays as number), 0) / filled.length)
      : null;
    return { applications, hires, avgFill };
  }, [analytics]);

  const chart = useMemo(() => {
    const top = [...analytics].sort((a, b) => b.applicationsCount - a.applicationsCount).slice(0, 10);
    return {
      labels: top.map((r) => jobTitle(r.jobId)),
      datasets: [
        {
          data: top.map((r) => r.applicationsCount),
          backgroundColor: colors.green,
          borderRadius: 4,
          maxBarThickness: 40,
        },
      ],
    };
  }, [analytics, jobTitle]);

  const columns = useAnalyticsColumns({ jobTitle });

  return (
    <div className={className}>
      <div className="filter-bar">
        <DatePicker.RangePicker
          className="range-picker"
          onChange={(range) => {
            setDateFrom(range?.[0] ? range[0].format(DATE_FMT) : undefined);
            setDateTo(range?.[1] ? range[1].format(DATE_FMT) : undefined);
          }}
        />
      </div>

      {isError && <Alert className="load-error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}

      <Spin spinning={isLoading}>
        <div className="kpi-cards">
          <KpiCard label={t('ANALYTICS.TOTAL_APPLICATIONS')} value={totals.applications} />
          <KpiCard label={t('ANALYTICS.TOTAL_HIRES')} value={totals.hires} />
          <KpiCard
            label={t('ANALYTICS.AVG_TIME_TO_FILL')}
            value={totals.avgFill != null ? t('ANALYTICS.DAYS', { days: totals.avgFill }) : '—'}
          />
          <KpiCard label={t('ANALYTICS.ACTIVE_JOBS')} value={analytics.length} />
        </div>

        {!isLoading && analytics.length === 0 ? (
          <EmptyState icon={['fas', 'chart-column']} title={t('EMPTY.ANALYTICS.TITLE')} description={t('EMPTY.ANALYTICS.DESC')} />
        ) : (
          <>
            <div className="chart-section">
              <Panel padding="16px 18px">
                <div className="chart-title">{t('ANALYTICS.APPLICATIONS_PER_JOB')}</div>
                <div className="chart-area">
                  <Bar data={chart} options={CHART_OPTS} />
                </div>
              </Panel>
            </div>

            <Panel>
              <Table dataSource={analytics} columns={columns} rowKey="jobId" pagination={{ hideOnSinglePage: true }} />
            </Panel>
          </>
        )}
      </Spin>
    </div>
  );
};

const AnalyticsPageStyled = styled(AnalyticsPage)`
  .filter-bar {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  .range-picker {
    height: 36px;
    border-radius: 8px;
    background: #fff;
  }

  .load-error-alert {
    margin-bottom: 12px;
  }

  .kpi-cards {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  .chart-section {
    margin-bottom: 16px;
  }

  .chart-title {
    font-size: 15px;
    font-weight: 600;
    color: #1f2c3d;
    margin-bottom: 12px;
  }

  .chart-area {
    height: 260px;
  }
`;

export default AnalyticsPageStyled;
