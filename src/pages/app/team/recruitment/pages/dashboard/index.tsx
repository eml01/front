import Icon from '@/components/icon/Icon';
import { useApplicationProfile, useApplications } from '@/pages/app/team/recruitment/hooks/useApplications';
import { useInterviews } from '@/pages/app/team/recruitment/hooks/useInterviews';
import { useJobs } from '@/pages/app/team/recruitment/hooks/useJobs';
import { usePipelines } from '@/pages/app/team/recruitment/hooks/usePipelines';
import {
  CandidateAvatar,
  CandidateDrawer,
  Chip,
  EmptyState,
  KpiCard,
  Panel,
  StageFunnel,
  SourceTag,
} from '@/pages/app/team/recruitment/components';
import type { FunnelStep } from '@/pages/app/team/recruitment/components/StageFunnel';
import { CHART_OPTS } from '@/pages/app/team/recruitment/utils/charts';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import colors from '@/styles/colors';
import { Alert, Spin, message } from 'antd';
import moment from 'moment';
import React, { useEffect, useMemo, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { useTranslation } from 'react-i18next';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import TodayBand, { TodayAction } from './TodayBand';

// Two series need a legend, which the shared options switch off.
const WEEKLY_OPTS = {
  ...CHART_OPTS,
  plugins: {
    ...(CHART_OPTS as { plugins?: object }).plugins,
    legend: { display: true, position: 'top' as const, align: 'end' as const, labels: { boxWidth: 8, usePointStyle: true } },
  },
};

// Day labels the design uses on the interview list: today, tomorrow, weekday.
const CALENDAR_FMT = { sameDay: '[Aujourd\u2019hui]', nextDay: '[Demain]', nextWeek: 'dddd', sameElse: 'DD MMM' };

const DashboardPage: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const weekAgo = moment().subtract(7, 'days').format('YYYY-MM-DD');

  const { data: appData, isLoading, isError: appsError } = useApplications({ perPage: 100 });
  const { data: newData, isError: newError } = useApplications({ appliedFrom: weekAgo, perPage: 1 });
  const { data: jobsData, isError: jobsError } = useJobs({ status: 'published', perPage: 1 });
  const { data: interviewData, isError: interviewsError } = useInterviews({ perPage: 100 });
  const { data: pipelines } = usePipelines();
  const history = useHistory();
  const { url } = useRouteMatch();
  const hasError = appsError || newError || jobsError || interviewsError;

  const applications = appData?.applications ?? [];
  const totalApplications = appData?.meta?.total ?? applications.length;
  const newApplications = newData?.meta?.total ?? 0;
  const openJobs = jobsData?.meta?.total ?? 0;

  const upcomingInterviews = useMemo(() => {
    const now = moment();
    return (interviewData?.interviews ?? [])
      .filter((iv) => iv.status !== 'cancelled' && moment(iv.scheduledAt).isSameOrAfter(now, 'minute'))
      .sort((a, b) => moment(a.scheduledAt).valueOf() - moment(b.scheduledAt).valueOf());
  }, [interviewData]);

  const interviewsThisWeek = useMemo(
    () =>
      (interviewData?.interviews ?? []).filter(
        (iv) => iv.status !== 'cancelled' && moment(iv.scheduledAt).isSame(moment(), 'isoWeek'),
      ).length,
    [interviewData],
  );

  const recentApplications = useMemo(
    () => [...applications].sort((a, b) => moment(b.appliedAt).valueOf() - moment(a.appliedAt).valueOf()).slice(0, 8),
    [applications],
  );

  // Funnel steps follow the pipeline's own stage order; counting straight off the
  // applications would order them by whoever happened to apply first.
  const funnelSteps = useMemo<FunnelStep[]>(() => {
    const byStageId = new Map<string, number>();
    applications.forEach((a) => {
      if (!a.stage) return;
      byStageId.set(a.stage.id, (byStageId.get(a.stage.id) ?? 0) + 1);
    });

    const ordered = pipelines?.find((p) => p.isDefault)?.stages ?? pipelines?.[0]?.stages ?? [];
    if (ordered.length > 0) {
      return ordered.map((stage) => ({ id: stage.id, name: stage.name, count: byStageId.get(stage.id) ?? 0 }));
    }

    // No pipeline loaded yet: fall back to what the applications themselves say.
    const seen = new Map<string, { name: string; count: number }>();
    applications.forEach((a) => {
      if (!a.stage) return;
      const entry = seen.get(a.stage.id);
      if (entry) entry.count += 1;
      else seen.set(a.stage.id, { name: a.stage.name, count: 1 });
    });
    return Array.from(seen, ([id, v]) => ({ id, name: v.name, count: v.count }));
  }, [applications, pipelines]);

  // Received against hired, week by week: the design pairs the two so the intake
  // is read next to what it actually produced.
  const weeklyChart = useMemo(() => {
    const weeks = Array.from({ length: 10 }, (_, i) =>
      moment()
        .startOf('isoWeek')
        .subtract(9 - i, 'weeks'),
    );
    return {
      labels: weeks.map((w) => `S${w.isoWeek()}`),
      datasets: [
        {
          label: t('DASHBOARD.RECEIVED'),
          data: weeks.map((w) => applications.filter((a) => moment(a.appliedAt).isSame(w, 'isoWeek')).length),
          backgroundColor: rc.green,
          borderRadius: 4,
          maxBarThickness: 18,
        },
        {
          label: t('DASHBOARD.HIRED'),
          data: weeks.map(
            (w) => applications.filter((a) => a.hiredAt && moment(a.hiredAt).isSame(w, 'isoWeek')).length,
          ),
          backgroundColor: rc.teal,
          borderRadius: 4,
          maxBarThickness: 18,
        },
      ],
    };
  }, [applications, t]);

  // Waiting on us: still in play, and sitting in their current stage the longest.
  const awaitingDecision = useMemo(
    () =>
      applications
        .filter((a) => !a.archivedAt && !a.hiredAt && !a.rejectedAt && !a.stage?.isHired && !a.stage?.isRejected)
        .map((a) => ({ application: a, waitingDays: moment().diff(moment(a.movedToStageAt ?? a.appliedAt), 'days') }))
        .sort((x, y) => y.waitingDays - x.waitingDays)
        .slice(0, 5),
    [applications],
  );

  const STALE_AFTER_DAYS = 5;

  const todayActions = useMemo<TodayAction[]>(() => {
    // "To sort": still in the pipeline's opening stage.
    const firstStageOrder = Math.min(...applications.map((a) => a.stage?.order ?? Infinity));
    const toSort = applications.filter(
      (a) => !a.archivedAt && !a.rejectedAt && a.stage?.order === firstStageOrder,
    );
    const toSortJobs = Array.from(new Set(toSort.map((a) => a.jobTitle).filter(Boolean))).slice(0, 3);

    // Interviews the candidate has not confirmed a slot for yet.
    const toConfirm = (interviewData?.interviews ?? []).filter((iv) => iv.status === 'proposed');
    const toConfirmToday = toConfirm.filter((iv) => iv.scheduledAt && moment(iv.scheduledAt).isSame(moment(), 'day'));

    const stale = awaitingDecision.filter((row) => row.waitingDays > STALE_AFTER_DAYS);

    return [
      {
        key: 'to-sort',
        count: toSort.length,
        label: t('DASHBOARD.TODAY_TO_SORT'),
        detail: toSortJobs.length ? toSortJobs.join(', ') : null,
        linkLabel: t('DASHBOARD.TODAY_OPEN_PIPELINE'),
        onClick: () => history.push(`${url}/pipeline`),
      },
      {
        key: 'to-confirm',
        count: toConfirm.length,
        label: t('DASHBOARD.TODAY_TO_CONFIRM'),
        detail: toConfirmToday.length ? t('DASHBOARD.TODAY_OF_WHICH_TODAY', { count: toConfirmToday.length }) : null,
        onClick: () => history.push(`${url}/interviews`),
      },
      {
        key: 'stale',
        count: stale.length,
        label: t('DASHBOARD.TODAY_NO_REPLY'),
        detail: stale.length ? t('DASHBOARD.TODAY_WAITING_OVER', { days: STALE_AFTER_DAYS }) : null,
        onClick: () => history.push(`${url}/candidates`),
      },
    ];
  }, [applications, interviewData, awaitingDecision, t, history, url]);

  const hiredThisMonth = useMemo(
    () => applications.filter((a) => a.hiredAt && moment(a.hiredAt).isSame(moment(), 'month')).length,
    [applications],
  );

  // Candidature to contract, over the hires we can actually date.
  const avgTimeToHire = useMemo(() => {
    const hired = applications.filter((a) => a.hiredAt);
    if (!hired.length) return null;
    const total = hired.reduce((sum, a) => sum + moment(a.hiredAt as string).diff(moment(a.appliedAt), 'days'), 0);
    return Math.round(total / hired.length);
  }, [applications]);

  const [selectedApplicationId, setSelectedApplicationId] = useState<string | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data: profile, isError: profileError } = useApplicationProfile(
    drawerOpen ? selectedApplicationId : undefined,
  );

  useEffect(() => {
    if (profileError) {
      message.error(t('COMMON.LOAD_ERROR'));
      setDrawerOpen(false);
    }
  }, [profileError, t]);

  const openApplicationById = (id: string) => {
    setSelectedApplicationId(id);
    setDrawerOpen(true);
  };

  return (
    <div className={className}>
      {hasError && <Alert className="error-alert" type="error" showIcon message={t('COMMON.LOAD_ERROR')} />}

      <Spin spinning={isLoading}>
        <TodayBand actions={todayActions} />

        <div className="kpi-cards">
          <KpiCard
            label={t('DASHBOARD.TOTAL_APPLICATIONS')}
            value={totalApplications}
            caption={t('DASHBOARD.NEW_THIS_WEEK', { count: newApplications })}
          />
          <KpiCard
            label={t('DASHBOARD.AVG_TIME_TO_HIRE')}
            value={avgTimeToHire != null ? t('ANALYTICS.DAYS', { days: avgTimeToHire }) : '—'}
            caption={t('DASHBOARD.APPLICATION_TO_CONTRACT')}
          />
          <KpiCard label={t('DASHBOARD.HIRED_THIS_MONTH')} value={hiredThisMonth} />
          <KpiCard label={t('DASHBOARD.OPEN_JOBS')} value={openJobs} />
        </div>

        <div className="chart-row">
          <div className="chart-panel">
            <Panel padding="16px 18px">
              <div className="section-title">{t('DASHBOARD.BY_STAGE')}</div>
              <div className="chart-box">
                {funnelSteps.length ? (
                  <StageFunnel steps={funnelSteps} />
                ) : (
                  <EmptyState icon={['fas', 'users']} title={t('EMPTY.APPLICATIONS.TITLE')} description={t('EMPTY.APPLICATIONS.DESC')} />
                )}
              </div>
            </Panel>
          </div>
          <div className="chart-panel">
            <Panel padding="16px 18px">
              <div className="section-title">{t('DASHBOARD.OVER_TIME')}</div>
              <div className="chart-box">
                <Bar data={weeklyChart} options={WEEKLY_OPTS} />
              </div>
            </Panel>
          </div>
        </div>

        <div className="list-row">
          <div className="list-panel">
            <Panel padding="16px 18px">
              <div className="panel-head">
                <span className="section-title">{t('DASHBOARD.AWAITING_DECISION')}</span>
                <a className="panel-link" onClick={() => history.push(`${url}/candidates`)}>
                  {t('DASHBOARD.SEE_ALL')} →
                </a>
              </div>
              {awaitingDecision.length === 0 ? (
                <EmptyState
                  icon={['fas', 'users']}
                  title={t('EMPTY.APPLICATIONS.TITLE')}
                  description={t('EMPTY.APPLICATIONS.DESC')}
                />
              ) : (
                awaitingDecision.map(({ application: a, waitingDays }) => (
                  <div className="list-item-row" key={a.id} onClick={() => openApplicationById(a.id)}>
                    <CandidateAvatar name={`${a.candidateDetails.firstName} ${a.candidateDetails.lastName}`} />
                    <div className="item-body">
                      <div className="item-name">
                        {a.candidateDetails.firstName} {a.candidateDetails.lastName}
                      </div>
                      <div className="item-sub">{a.jobTitle}</div>
                    </div>
                    {/* Past the stale threshold the wait is the point, so it is
                        called out rather than left as a neutral chip. */}
                    {waitingDays > STALE_AFTER_DAYS ? (
                      <span className="wait-chip is-late">{t('DASHBOARD.WAITING_DAYS', { days: waitingDays })}</span>
                    ) : (
                      <SourceTag source={a.source} />
                    )}
                    <span className="item-age">{t('DASHBOARD.DAYS_SHORT', { days: waitingDays })}</span>
                  </div>
                ))
              )}
            </Panel>
          </div>

          <div className="list-panel">
            <Panel padding="16px 18px">
              <div className="panel-head">
                <span className="section-title">{t('DASHBOARD.UPCOMING_INTERVIEWS')}</span>
                <span className="panel-meta">
                  {t('DASHBOARD.THIS_WEEK', { count: interviewsThisWeek })}
                </span>
              </div>
              {upcomingInterviews.length === 0 ? (
                <EmptyState
                  icon={['fas', 'calendar']}
                  title={t('EMPTY.UPCOMING.TITLE')}
                  description={t('EMPTY.UPCOMING.DESC')}
                />
              ) : (
                upcomingInterviews.slice(0, 5).map((iv) => (
                  <div className="list-item-row" key={iv.id} onClick={() => openApplicationById(iv.applicationId)}>
                    <div className="item-when">
                      <div className="when-time">{moment(iv.scheduledAt).format('HH:mm')}</div>
                      <div className="when-day">{moment(iv.scheduledAt).calendar(null, CALENDAR_FMT)}</div>
                    </div>
                    <div className="item-body">
                      <div className="item-name">{iv.candidateName}</div>
                      <div className="item-sub">
                        {[iv.jobTitle, iv.interviewers[0]?.name].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    {iv.status === 'proposed' ? (
                      <span className="wait-chip is-late">{t('INTERVIEWS.STATUS.PROPOSED')}</span>
                    ) : (
                      <Chip icon={<Icon icon={['fas', iv.type === 'video' ? 'video' : 'location-dot']} />}>
                        {t(`INTERVIEWS.TYPE.${iv.type.toUpperCase()}`, iv.type)}
                      </Chip>
                    )}
                  </div>
                ))
              )}
            </Panel>
          </div>
        </div>
      </Spin>

      <CandidateDrawer application={profile ?? null} open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
};

const DashboardPageStyled = styled(DashboardPage)`
  .section-title {
    font-size: 15px;
    font-weight: 600;
    color: #1f2c3d;
    margin-bottom: 12px;
  }

  .error-alert {
    margin-bottom: 12px;
  }

  .kpi-cards {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  .chart-row {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 16px;
    align-items: stretch;
  }

  .chart-panel {
    flex: 1 1 340px;
    min-width: 300px;
    display: flex;
  }

  /* A 300px floor plus the page padding is already wider than a small phone,
     and a panel that cannot shrink pushes the whole board sideways. */
  @media (max-width: 900px) {
    .chart-panel,
    .list-panel {
      min-width: 0;
      flex-basis: 100%;
    }
  }

  .chart-panel > * {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  .chart-box {
    flex: 1;
    min-height: 240px;
  }

  .list-row {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
  }

  .panel-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;

    .section-title {
      margin-bottom: 0;
    }
  }

  .panel-link {
    font-size: 12px;
    font-weight: 600;
    color: ${rc.teal};
  }

  .panel-meta {
    font-size: 12px;
    color: ${rc.textFaint};
  }

  /* Fixed-width time column so the names line up down the list. */
  .item-when {
    flex: 0 0 62px;
  }

  .when-time {
    font-size: 13px;
    font-weight: 600;
    color: ${rc.text};
    line-height: 1.2;
  }

  .when-day {
    font-size: 11px;
    color: ${rc.textFaint};
    line-height: 1.2;
  }

  .item-age {
    flex: 0 0 auto;
    font-size: 11px;
    color: ${rc.textFaint};
  }

  .wait-chip {
    flex: 0 0 auto;
    border-radius: ${rc.radiusPill}px;
    padding: 4px 9px;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
    background: ${rc.canvas};
    color: ${rc.textMuted};

    /* Past the threshold the wait is the message, so it stops being neutral. */
    &.is-late {
      background: rgba(245, 158, 92, 0.14);
      color: #95604a;
    }
  }

  .list-panel {
    flex: 1 1 320px;
    min-width: 280px;
  }

  .list-item-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 0;
    border-bottom: 1px solid ${colors.greyLight};
    cursor: pointer;
  }

  .green-calendar-icon {
    color: ${colors.green};
  }

  .item-body {
    flex: 1;
  }

  .item-name {
    font-weight: 600;
  }

  .item-sub {
    color: ${colors.grey};
    font-size: 12px;
  }
`;

export default DashboardPageStyled;
