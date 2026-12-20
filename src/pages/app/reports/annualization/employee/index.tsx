import AppContext from '@/pages/app/context';
import {
  IAnnualizationAssignment,
  IAnnualizationConfig,
  IAnnualizationCounterSummary,
  IAnnualizationWeeklyEntry,
} from '@/types/annualization.model';
import { convertDecimalHourToTime, handleError } from '@/utils';
import { DownloadOutlined, ReloadOutlined, ArrowLeftOutlined, LeftOutlined, RightOutlined, LockOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Col, Progress, Row, Spin, Table, Tag, Tooltip, message } from 'antd';
import axios from 'axios';
import { saveAs } from 'file-saver';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import ClosureHistorySection from './components/ClosureHistorySection';
import ClosureIndividualModal from './components/ClosureIndividualModal';
import WeeklyChart from './components/WeeklyChart';

interface Props {
  className?: string;
}

/** Format a decimal-hour value as signed HH:MM (+02:30 / -01:15 / 00:00) */
const formatSignedTime = (value: number | null | undefined): string => {
  if (value == null) return '-';
  const abs = Math.abs(value);
  let hours = Math.floor(abs);
  let minutes = Math.round((abs - hours) * 60);
  if (minutes === 60) {
    hours += 1;
    minutes = 0;
  }
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

/** Format a decimal-hour value as unsigned HH:MM */
const formatTime = (value: number | null | undefined): string => {
  if (value == null) return '-';
  return convertDecimalHourToTime(value);
};

const EmployeeDetailPage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { assignmentId } = useParams() as { assignmentId: string };
  const {
    state: { activeDepartmentId, activeDepartment },
  } = useContext(AppContext);

  const [loading, setLoading] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [summary, setSummary] = useState<IAnnualizationCounterSummary | null>(null);
  const [counters, setCounters] = useState<IAnnualizationWeeklyEntry[]>([]);
  const [config, setConfig] = useState<IAnnualizationConfig | null>(null);
  const [employeeName, setEmployeeName] = useState('');
  const [allAssignments, setAllAssignments] = useState<IAnnualizationAssignment[]>([]);
  const [closureModalVisible, setClosureModalVisible] = useState(false);
  const [closureRefreshKey, setClosureRefreshKey] = useState(0);

  useEffect(() => {
    fetchData();
  }, [assignmentId, activeDepartmentId]);

  const fetchData = async () => {
    if (!activeDepartmentId || !assignmentId) return;
    setLoading(true);
    try {
      const [summaryRes, countersRes] = await Promise.all([
        axios.get(
          `${process.env.REACT_APP_API_URL}/v3/annualization/assignments/${assignmentId}/counters/summary`,
          { params: { departmentId: activeDepartmentId } },
        ),
        axios.get(
          `${process.env.REACT_APP_API_URL}/v3/annualization/assignments/${assignmentId}/counters`,
          { params: { departmentId: activeDepartmentId } },
        ),
      ]);

      const summaryData = summaryRes.data?.data || summaryRes.data;
      setSummary(summaryData);

      const rawCounters = countersRes.data?.data || countersRes.data;
      const countersList = Array.isArray(rawCounters) ? rawCounters : [];
      countersList.sort((a: IAnnualizationWeeklyEntry, b: IAnnualizationWeeklyEntry) =>
        (b.weekStart || b.isoWeek || '').localeCompare(a.weekStart || a.isoWeek || ''),
      );
      setCounters(countersList);

      // Fetch config + assignments to get employee name and config details
      if (summaryData?.configId) {
        try {
          const [configRes, assignmentsRes] = await Promise.all([
            axios.get(
              `${process.env.REACT_APP_API_URL}/v3/annualization/configs/${summaryData.configId}`,
              { params: { departmentId: activeDepartmentId } },
            ),
            axios.get(
              `${process.env.REACT_APP_API_URL}/v3/annualization/configs/${summaryData.configId}/assignments`,
              { params: { departmentId: activeDepartmentId } },
            ),
          ]);
          setConfig(configRes.data?.data || configRes.data);

          const fetchedAssignments: IAnnualizationAssignment[] = assignmentsRes.data?.data || assignmentsRes.data || [];
          // Sort assignments by employee name for consistent prev/next navigation
          fetchedAssignments.sort((a, b) => {
            const nameA = `${a.employee?.firstName || ''} ${a.employee?.lastName || ''}`.trim();
            const nameB = `${b.employee?.firstName || ''} ${b.employee?.lastName || ''}`.trim();
            return nameA.localeCompare(nameB);
          });
          setAllAssignments(fetchedAssignments);
          const match = fetchedAssignments.find((a) => String(a.id) === String(assignmentId));
          if (match?.employee) {
            setEmployeeName(
              `${match.employee.firstName || ''} ${match.employee.lastName || ''}`.trim(),
            );
          }
        } catch (_e) {
          // Config/assignments fetch is optional — degrade gracefully
        }
      }
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const onRecalculate = () => {
    setRecalculating(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/annualization/assignments/${assignmentId}/counters/recalculate`,
        {},
        { params: { departmentId: activeDepartmentId } },
      )
      .then(() => {
        message.success(t('ANNUALIZATION.EMPLOYEE.RECALCULATED'));
        fetchData();
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setRecalculating(false);
      });
  };

  const onDownloadCsv = () => {
    const BOM = '\uFEFF';
    const SEP = ';';
    const header = [
      t('ANNUALIZATION.EMPLOYEE.WEEK'),
      t('ANNUALIZATION.EMPLOYEE.PERIOD'),
      t('ANNUALIZATION.EMPLOYEE.HOURS_WORKED'),
      t('ANNUALIZATION.EMPLOYEE.ASSIMILATED_SHORT'),
      t('ANNUALIZATION.EMPLOYEE.TOTAL_EFFECTIVE'),
      t('ANNUALIZATION.EMPLOYEE.CONTRACT_BASE'),
      t('ANNUALIZATION.EMPLOYEE.DELTA'),
      t('ANNUALIZATION.EMPLOYEE.CUMULATIVE_DELTA'),
      t('ANNUALIZATION.EMPLOYEE.FLUSHED_OVERTIME'),
    ].join(SEP);

    // Sort chronologically for CSV (oldest first)
    const sorted = [...counters].sort((a, b) =>
      (a.weekStart || a.isoWeek || '').localeCompare(b.weekStart || b.isoWeek || ''),
    );

    const rows = sorted.map((c) => {
      const weekLabel = c.isoWeek || c.isoWeek === 0 ? `S${String(c.isoWeek).replace(/^\d{4}-W/, '')}` : '-';
      const period =
        c.weekStart && c.weekEnd
          ? `${moment(c.weekStart).format('DD/MM')} au ${moment(c.weekEnd).format('DD/MM/YY')}`
          : '-';
      return [
        weekLabel,
        period,
        formatTime(c.hoursClocked),
        formatTime(c.hoursAssimilated),
        formatTime(c.hoursUsed),
        formatTime(c.contractBase),
        formatSignedTime(c.weeklyDelta),
        formatSignedTime(c.cumulativeDelta),
        c.flushedOvertime > 0 ? formatTime(c.flushedOvertime) : '-',
      ].join(SEP);
    });

    const csv = BOM + [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const name = displayName.replace(/\s+/g, '_');
    saveAs(blob, `modulation_${name}.csv`);
  };

  const displayName =
    employeeName ||
    (summary?.employee ? `${summary.employee.firstName || ''} ${summary.employee.lastName || ''}`.trim() : '');

  // Prev/Next navigation
  const { prevAssignment, nextAssignment } = useMemo(() => {
    if (allAssignments.length === 0) return { prevAssignment: null, nextAssignment: null };
    const currentIndex = allAssignments.findIndex((a) => String(a.id) === String(assignmentId));
    if (currentIndex === -1) return { prevAssignment: null, nextAssignment: null };
    return {
      prevAssignment: currentIndex > 0 ? allAssignments[currentIndex - 1] : null,
      nextAssignment: currentIndex < allAssignments.length - 1 ? allAssignments[currentIndex + 1] : null,
    };
  }, [allAssignments, assignmentId]);

  const getAssignmentName = (a: IAnnualizationAssignment) =>
    `${a.employee?.firstName || ''} ${a.employee?.lastName || ''}`.trim();

  const navigateToAssignment = (a: IAnnualizationAssignment) => {
    history.push(`/app/reports/annualization/employee/${a.id}`);
  };

  // Progress calculation
  const referenceHours = config?.referenceHours || 0;
  const totalWorked = summary?.totalWorked || 0;
  const progressPercent = referenceHours > 0 ? Math.round((totalWorked / referenceHours) * 100) : 0;

  // Current balance = last (most recent) cumulative delta from the counters table
  const currentBalance = counters.length > 0 ? counters[0].cumulativeDelta : null;

  // Balance color
  const balanceColor =
    currentBalance != null
      ? currentBalance > 0
        ? '#52c41a'
        : currentBalance < 0
        ? '#ff4d4f'
        : undefined
      : undefined;

  const columns = [
    {
      title: <Tooltip title={t('ANNUALIZATION.EMPLOYEE.WEEK_TOOLTIP')}>{t('ANNUALIZATION.EMPLOYEE.WEEK')}</Tooltip>,
      key: 'week',
      width: 200,
      render: (_: any, record: IAnnualizationWeeklyEntry) => {
        if (!record.isoWeek && record.isoWeek !== 0) return '-';
        const isoStr = String(record.isoWeek);
        const weekNum = isoStr.replace(/^\d{4}-W/, '');
        const startStr = record.weekStart ? moment(record.weekStart).format('DD/MM') : '';
        const endStr = record.weekEnd ? moment(record.weekEnd).format('DD/MM/YY') : '';
        const label = `S${weekNum} - ${startStr} au ${endStr}`;
        if (record.weekStart) {
          return (
            <a style={{ whiteSpace: 'nowrap' }} onClick={() => history.push(`/app/hours/manage/week/${record.weekStart}`)}>{label}</a>
          );
        }
        return <span style={{ whiteSpace: 'nowrap' }}>{label}</span>;
      },
    },
    {
      title: config?.calculationBase === 'clockin'
        ? <Tooltip title={t('ANNUALIZATION.EMPLOYEE.HOURS_WORKED_TOOLTIP')}>{t('ANNUALIZATION.EMPLOYEE.HOURS_WORKED')}</Tooltip>
        : <Tooltip title={t('ANNUALIZATION.EMPLOYEE.HOURS_PLANNED_TOOLTIP')}>{t('ANNUALIZATION.EMPLOYEE.HOURS_PLANNED')}</Tooltip>,
      dataIndex: config?.calculationBase === 'clockin' ? 'hoursClocked' : 'hoursPlanned',
      key: 'hours',
      width: 120,
      render: (value: number) => formatTime(value),
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.EMPLOYEE.ASSIMILATED_TOOLTIP')}>{t('ANNUALIZATION.EMPLOYEE.ASSIMILATED_SHORT')}</Tooltip>,
      dataIndex: 'hoursAssimilated',
      key: 'hoursAssimilated',
      width: 110,
      render: (value: number) => formatTime(value),
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.EMPLOYEE.TOTAL_EFFECTIVE_TOOLTIP')}>{t('ANNUALIZATION.EMPLOYEE.TOTAL_EFFECTIVE')}</Tooltip>,
      key: 'totalEffective',
      width: 110,
      render: (_: any, record: IAnnualizationWeeklyEntry) => (
        <strong>{formatTime((record.hoursUsed || 0) + (record.hoursAssimilated || 0))}</strong>
      ),
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.EMPLOYEE.CONTRACT_BASE_TOOLTIP')}>{t('ANNUALIZATION.EMPLOYEE.CONTRACT_BASE')}</Tooltip>,
      dataIndex: 'contractBase',
      key: 'contractBase',
      width: 110,
      render: (value: number) => formatTime(value),
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.EMPLOYEE.DELTA_TOOLTIP')}>{t('ANNUALIZATION.EMPLOYEE.DELTA')}</Tooltip>,
      dataIndex: 'weeklyDelta',
      key: 'weeklyDelta',
      width: 90,
      render: (value: number) => {
        if (value == null) return '-';
        const color = value > 0 ? '#52c41a' : value < 0 ? '#ff4d4f' : undefined;
        return <span style={{ color, fontWeight: 600 }}>{formatSignedTime(value)}</span>;
      },
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.EMPLOYEE.CUMULATIVE_DELTA_TOOLTIP')}>{t('ANNUALIZATION.EMPLOYEE.CUMULATIVE_DELTA')}</Tooltip>,
      dataIndex: 'cumulativeDelta',
      key: 'cumulativeDelta',
      width: 140,
      render: (value: number, record: IAnnualizationWeeklyEntry) => {
        if (value == null) return '-';
        const color = value > 0 ? '#52c41a' : value < 0 ? '#ff4d4f' : undefined;
        const isFirstWeek = counters.length > 0 && record.id === counters[counters.length - 1].id;
        const currentAssignment = allAssignments.find((a) => String(a.id) === String(assignmentId));
        const initialBalance = currentAssignment?.initialBalanceHours;
        return (
          <span>
            <span style={{ color, fontWeight: 600 }}>{formatSignedTime(value)}</span>
            {isFirstWeek && initialBalance != null && initialBalance !== 0 && (
              <Tooltip title={`${t('ANNUALIZATION.CLOSURE.INITIAL_BALANCE_LINE')} : ${initialBalance > 0 ? '+' : ''}${initialBalance}h${currentAssignment?.initialBalanceReason ? ` (${currentAssignment.initialBalanceReason})` : ''}`}>
                <Tag color={initialBalance > 0 ? 'green' : 'orange'} style={{ marginLeft: 4, fontSize: 11 }}>
                  {initialBalance > 0 ? '+' : ''}{initialBalance}h
                </Tag>
              </Tooltip>
            )}
          </span>
        );
      },
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.EMPLOYEE.FLUSHED_OVERTIME_TOOLTIP')}>{t('ANNUALIZATION.EMPLOYEE.FLUSHED_OVERTIME')}</Tooltip>,
      dataIndex: 'flushedOvertime',
      key: 'flushedOvertime',
      width: 100,
      render: (value: number) => (value != null && value > 0 ? formatTime(value) : '-'),
    },
  ];

  return (
    <div className={className}>
      {/* Header */}
      <div className="header">
        <div>
          <h2>
            {t('ANNUALIZATION.EMPLOYEE.MODULATION_COUNTER')}
            {displayName ? ` — ${displayName}` : ''}
          </h2>
          {config && (
            <div className="subtitle">
              {t('ANNUALIZATION.EMPLOYEE.PERIOD_LABEL')} :{' '}
              {moment(config.periodStart).format('DD/MM/YYYY')} au{' '}
              {moment(config.periodEnd).format('DD/MM/YYYY')} |{' '}
              {t('ANNUALIZATION.EMPLOYEE.WEEKLY_BASE')} : {config.weeklyLow}h |{' '}
              {t('ANNUALIZATION.EMPLOYEE.ANNUAL_QUOTA')} : {config.referenceHours}h
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Button
            icon={<LeftOutlined />}
            disabled={!prevAssignment}
            onClick={() => prevAssignment && navigateToAssignment(prevAssignment)}
          >
            {prevAssignment ? getAssignmentName(prevAssignment) : t('ANNUALIZATION.EMPLOYEE.PREV')}
          </Button>
          <Button
            disabled={!nextAssignment}
            onClick={() => nextAssignment && navigateToAssignment(nextAssignment)}
          >
            {nextAssignment ? getAssignmentName(nextAssignment) : t('ANNUALIZATION.EMPLOYEE.NEXT')}
            <RightOutlined />
          </Button>
          <Button type="primary" icon={<DownloadOutlined />} onClick={onDownloadCsv} disabled={counters.length === 0}>
            {t('ANNUALIZATION.EMPLOYEE.DOWNLOAD')}
          </Button>
          <Button
            icon={<LockOutlined />}
            onClick={() => setClosureModalVisible(true)}
          >
            {t('ANNUALIZATION.CLOSURE.START_CLOSURE')}
          </Button>
          <Button
            icon={<ReloadOutlined />}
            onClick={onRecalculate}
            loading={recalculating}
            danger
          >
            {t('ANNUALIZATION.EMPLOYEE.RECALCULATE')}
          </Button>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => history.push('/app/reports/annualization/dashboard')}
            style={{ backgroundColor: '#00A651', borderColor: '#00A651', color: '#fff' }}
          >
            {t('GLOBAL.BACK')}
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        {/* Summary Cards */}
        {summary && (
          <Row gutter={[16, 16]} className="summary-cards">
            <Col xs={12} lg={6}>
              <Card>
                <div className="card-value" style={{ color: balanceColor }}>
                  {formatSignedTime(currentBalance)}
                </div>
                <div className="card-label">{t('ANNUALIZATION.EMPLOYEE.CURRENT_BALANCE')}</div>
              </Card>
            </Col>
            <Col xs={12} lg={6}>
              <Card>
                <div className="card-value">{formatTime(summary.totalWorked)}</div>
                <div className="card-label">{t('ANNUALIZATION.EMPLOYEE.TOTAL_WORKED')}</div>
              </Card>
            </Col>
            <Col xs={12} lg={6}>
              <Card>
                <div className="card-value">{formatTime(summary.prorataQuota)}</div>
                <div className="card-label">{t('ANNUALIZATION.EMPLOYEE.PRORATA_QUOTA')}</div>
              </Card>
            </Col>
            <Col xs={12} lg={6}>
              <Card>
                <div className="card-value">{progressPercent}%</div>
                {referenceHours > 0 && (
                  <>
                    <Progress
                      percent={Math.min(progressPercent, 100)}
                      showInfo={false}
                      strokeColor="#00A651"
                      style={{ marginTop: 4 }}
                    />
                    <div className="card-label">
                      {progressPercent}% {t('ANNUALIZATION.EMPLOYEE.OF_QUOTA')} ({formatTime(totalWorked)}/
                      {formatTime(referenceHours)})
                    </div>
                  </>
                )}
                {!referenceHours && (
                  <div className="card-label">{t('ANNUALIZATION.EMPLOYEE.ANNUAL_PROGRESS')}</div>
                )}
              </Card>
            </Col>
          </Row>
        )}

        {/* Chart */}
        {counters.length > 0 && (
          <Card title={t('ANNUALIZATION.EMPLOYEE.CHART_TITLE')} className="section-card">
            <WeeklyChart counters={counters} />
          </Card>
        )}

        {/* Table */}
        <Card title={t('ANNUALIZATION.EMPLOYEE.TABLE_TITLE')} className="section-card">
          <Table
            dataSource={counters}
            columns={columns}
            rowKey="id"
            pagination={false}
            scroll={{ x: 1000 }}
            locale={{ emptyText: t('GLOBAL.NO_DATA') }}
          />
        </Card>

        {/* Closure History */}
        <ClosureHistorySection assignmentId={assignmentId} refreshKey={closureRefreshKey} />

        {/* Closure Banner */}
        {config && (
          <Alert
            className="closure-banner"
            type="info"
            showIcon
            message={t('ANNUALIZATION.EMPLOYEE.CLOSURE_AVAILABLE', {
              date: moment(config.periodEnd).format('DD/MM/YYYY'),
            })}
            action={
              <Button
                size="small"
                type="primary"
                onClick={() => history.push(`/app/reports/annualization/config/${config.id}/closure`)}
              >
                {t('ANNUALIZATION.EMPLOYEE.LAUNCH_CLOSURE')}
              </Button>
            }
          />
        )}
      </Spin>

      <ClosureIndividualModal
        visible={closureModalVisible}
        onClose={() => setClosureModalVisible(false)}
        assignmentId={assignmentId}
        recordId={summary?.recordId}
        config={config}
        onSuccess={() => {
          setClosureRefreshKey((k) => k + 1);
          fetchData();
        }}
      />
    </div>
  );
};

export default styled(EmployeeDetailPage)`
  padding: 25px;

  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 16px;
    flex-wrap: wrap;
    gap: 12px;

    h2 {
      margin: 0;
      font-size: 22px;
    }

    .subtitle {
      color: rgba(0, 0, 0, 0.45);
      font-size: 13px;
      margin-top: 4px;
    }
  }

  .summary-cards {
    margin-bottom: 24px;

    .ant-card {
      text-align: center;
      height: 100%;
    }

    .card-value {
      font-size: 28px;
      font-weight: 700;
      line-height: 1.2;
    }

    .card-label {
      color: rgba(0, 0, 0, 0.45);
      font-size: 13px;
      margin-top: 4px;
    }
  }

  .section-card {
    margin-bottom: 24px;
  }

  .closure-banner {
    margin-top: 24px;
  }
`;
