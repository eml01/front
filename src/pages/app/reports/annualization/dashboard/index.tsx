import { usePusher } from '@/components/PusherProvider';
import AuthContext from '@/context';
import AppContext from '@/pages/app/context';
import {
  IAnnualizationAlert,
  IAnnualizationAssignment,
  IAnnualizationConfig,
  IAnnualizationDashboardSummary,
} from '@/types/annualization.model';
import { handleError } from '@/utils';
import { Button, Card, Col, Input, Progress, Row, Select, Spin, Table, Tag, Tooltip, message } from 'antd';
import axios from 'axios';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';
import AlertsBanner from '../components/AlertsBanner';

interface Props {
  className?: string;
}

const DashboardPage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { url } = useRouteMatch();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const {
    state: { userDetails },
  } = useContext(AuthContext);
  const pusher = usePusher();

  const [loading, setLoading] = useState(false);
  const [configs, setConfigs] = useState<IAnnualizationConfig[]>([]);
  const [selectedConfigId, setSelectedConfigId] = useState<string | undefined>(undefined);
  const [assignments, setAssignments] = useState<IAnnualizationAssignment[]>([]);
  const [alerts, setAlerts] = useState<IAnnualizationAlert[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [recalculating, setRecalculating] = useState(false);
  const [recalcProgress, setRecalcProgress] = useState({ done: 0, total: 0 });
  const recalcUpdatedIdsRef = useRef<Set<string>>(new Set());

  // Fetch configs + alerts on mount
  useEffect(() => {
    if (!activeDepartmentId) return;
    setLoading(true);
    Promise.all([
      axios.get(`${process.env.REACT_APP_API_URL}/v3/annualization/configs`, {
        params: { departmentId: activeDepartmentId },
      }),
      axios.get(`${process.env.REACT_APP_API_URL}/v3/annualization/alerts`, {
        params: { departmentId: activeDepartmentId },
      }),
    ])
      .then(([configsRes, alertsRes]) => {
        const rawConfigs = configsRes.data?.data || configsRes.data;
        const configsData = Array.isArray(rawConfigs) ? rawConfigs : [];
        setConfigs(configsData);
        const rawAlerts = alertsRes.data?.data || alertsRes.data;
        setAlerts(Array.isArray(rawAlerts) ? rawAlerts : []);
        // Auto-select first active config
        const activeConfig = configsData.find((c: IAnnualizationConfig) => (c.status || '').toUpperCase() === 'ACTIVE');
        if (activeConfig) {
          setSelectedConfigId(activeConfig.id);
        } else if (configsData.length > 0) {
          setSelectedConfigId(configsData[0].id);
        }
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [activeDepartmentId]);

  // Fetch assignments when config is selected
  useEffect(() => {
    if (!activeDepartmentId || !selectedConfigId) {
      setAssignments([]);
      return;
    }
    setLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${selectedConfigId}/assignments`, {
        params: { departmentId: activeDepartmentId, limit: 10000 },
      })
      .then(({ data }) => {
        const raw = data?.data || data;
        setAssignments(Array.isArray(raw) ? raw : []);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [activeDepartmentId, selectedConfigId]);

  // Helper to get employee display name
  const getEmployeeName = (a: IAnnualizationAssignment) => {
    if (a.employee) {
      return `${a.employee.firstName || ''} ${a.employee.lastName || ''}`.trim();
    }
    return '';
  };

  // Compute summary from assignments client-side
  const summary = useMemo<IAnnualizationDashboardSummary | null>(() => {
    if (assignments.length === 0) return null;
    const totalEmployees = assignments.length;
    const gaps = assignments.map((a) => a.latestDelta?.cumulativeDelta || 0);
    const averageGap = gaps.reduce((sum, g) => sum + g, 0) / totalEmployees;
    const employeesInOvertime = assignments.filter((a) => (a.latestDelta?.cumulativeDelta || 0) > 0).length;
    const employeesInDeficit = assignments.filter((a) => (a.latestDelta?.cumulativeDelta || 0) < 0).length;
    return { totalEmployees, averageGap, employeesInOvertime, employeesInDeficit };
  }, [assignments]);

  // Pusher listener for real-time assignment updates during recalculation
  const handleAssignmentRecalculated = useCallback(
    (data: any) => {
      if (!data?.assignment) return;
      const updated: IAnnualizationAssignment = data.assignment;
      setAssignments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      recalcUpdatedIdsRef.current.add(updated.id);
      setRecalcProgress((prev) => ({ ...prev, done: recalcUpdatedIdsRef.current.size }));
    },
    [],
  );

  const handleRecalculationCompleted = useCallback(
    (_data: any) => {
      setRecalculating(false);
      setRecalcProgress({ done: 0, total: 0 });
      recalcUpdatedIdsRef.current.clear();
      message.success(t('ANNUALIZATION.DASHBOARD.RECALCULATE_DONE'));
    },
    [t],
  );

  useEffect(() => {
    if (!pusher || !userDetails || !activeDepartmentId) return;

    const channelName = `private-App.User.${userDetails.id}.Department.${activeDepartmentId}`;
    let channel = pusher.channel(channelName);
    if (!channel) {
      channel = pusher.subscribe(channelName);
    }

    channel.bind('annualization.assignment.recalculated', handleAssignmentRecalculated);
    channel.bind('annualization.recalculation.completed', handleRecalculationCompleted);

    return () => {
      channel.unbind('annualization.assignment.recalculated', handleAssignmentRecalculated);
      channel.unbind('annualization.recalculation.completed', handleRecalculationCompleted);
    };
  }, [pusher, userDetails, activeDepartmentId, handleAssignmentRecalculated, handleRecalculationCompleted]);

  const onRecalculateAll = () => {
    if (!selectedConfigId || !activeDepartmentId) return;
    setRecalculating(true);
    recalcUpdatedIdsRef.current.clear();
    setRecalcProgress({ done: 0, total: assignments.length });
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/annualization/configs/${selectedConfigId}/recalculate`,
        {},
        { params: { departmentId: activeDepartmentId } },
      )
      .then(() => {
        message.info(t('ANNUALIZATION.DASHBOARD.RECALCULATE_STARTED'));
      })
      .catch((error) => {
        handleError(error);
        setRecalculating(false);
        setRecalcProgress({ done: 0, total: 0 });
      });
  };

  const filteredAssignments = assignments.filter((a) => {
    const name = getEmployeeName(a);
    const matchesSearch = name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || (a.status || '').toUpperCase() === statusFilter.toUpperCase();
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      title: <Tooltip title={t('ANNUALIZATION.DASHBOARD.NAME_TOOLTIP')}>{t('GLOBAL.NAME')}</Tooltip>,
      key: 'employeeName',
      render: (_: any, record: IAnnualizationAssignment) => getEmployeeName(record),
      sorter: (a: IAnnualizationAssignment, b: IAnnualizationAssignment) =>
        getEmployeeName(a).localeCompare(getEmployeeName(b)),
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.DASHBOARD.STATUS_TOOLTIP')}>{t('GLOBAL.STATUS')}</Tooltip>,
      dataIndex: 'status',
      key: 'status',
      render: (value: string) => (
        <Tag color={(value || '').toUpperCase() === 'ACTIVE' ? 'green' : 'default'}>{t(`ANNUALIZATION.STATUS.${(value || 'ACTIVE').toUpperCase()}`)}</Tag>
      ),
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.DASHBOARD.CONTRACT_HOURS_TOOLTIP')}>{t('ANNUALIZATION.DASHBOARD.CONTRACT_HOURS')}</Tooltip>,
      dataIndex: 'contractWeeklyHours',
      key: 'contractWeeklyHours',
      render: (value: number) => (value != null ? `${value}h/sem` : '-'),
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.DASHBOARD.EFFECTIVE_FROM_TOOLTIP')}>{t('ANNUALIZATION.DASHBOARD.EFFECTIVE_FROM')}</Tooltip>,
      dataIndex: 'effectiveFrom',
      key: 'effectiveFrom',
      render: (value: string) => value || '-',
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.DASHBOARD.CUMULATIVE_GAP_TOOLTIP')}>{t('ANNUALIZATION.DASHBOARD.CUMULATIVE_GAP')}</Tooltip>,
      key: 'cumulativeDelta',
      render: (_: any, record: IAnnualizationAssignment) => {
        const value = record.latestDelta?.cumulativeDelta;
        if (value == null) return '-';
        const color = value > 0 ? '#52c41a' : value < 0 ? '#ff4d4f' : undefined;
        return (
          <span style={{ color, fontWeight: 600 }}>
            {value > 0 ? '+' : ''}
            {value.toFixed(1)}h
          </span>
        );
      },
    },
    {
      title: <Tooltip title={t('ANNUALIZATION.DASHBOARD.LATEST_WEEK_TOOLTIP')}>{t('ANNUALIZATION.DASHBOARD.LATEST_WEEK')}</Tooltip>,
      key: 'latestWeek',
      render: (_: any, record: IAnnualizationAssignment) =>
        record.latestDelta?.week || '-',
    },
  ];

  return (
    <div className={className}>
      <div className="header">
        <h2>{t('ANNUALIZATION.DASHBOARD.TITLE')}</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {configs.length > 0 && (
            <Select
              value={selectedConfigId}
              onChange={setSelectedConfigId}
              style={{ minWidth: 250 }}
              placeholder={t('ANNUALIZATION.DASHBOARD.SELECT_CONFIG')}
            >
              {configs.map((config) => (
                <Select.Option key={config.id} value={config.id}>
                  {config.name}
                </Select.Option>
              ))}
            </Select>
          )}
          <Button
            onClick={onRecalculateAll}
            loading={recalculating}
            disabled={!selectedConfigId || assignments.length === 0}
          >
            {t('ANNUALIZATION.DASHBOARD.RECALCULATE_ALL')}
          </Button>
          <Button onClick={() => history.push(url.replace('/dashboard', '/config'))}>
            {t('ANNUALIZATION.CONFIG.TITLE')}
          </Button>
        </div>
      </div>

      {recalculating && recalcProgress.total > 0 && (
        <Progress
          percent={Math.round((recalcProgress.done / recalcProgress.total) * 100)}
          status="active"
          format={() => `${recalcProgress.done}/${recalcProgress.total}`}
          style={{ marginBottom: 16 }}
        />
      )}

      <AlertsBanner alerts={alerts} />

      <Spin spinning={loading}>
        {summary && (
          <Row gutter={[16, 16]} className="summary-cards">
            <Col xs={12} lg={6}>
              <Card>
                <div className="card-value">{summary.totalEmployees}</div>
                <div className="card-label">{t('ANNUALIZATION.DASHBOARD.TOTAL_EMPLOYEES')}</div>
              </Card>
            </Col>
            <Col xs={12} lg={6}>
              <Card>
                <div className="card-value">
                  {summary.averageGap > 0 ? '+' : ''}
                  {summary.averageGap.toFixed(1)}h
                </div>
                <div className="card-label">{t('ANNUALIZATION.DASHBOARD.AVERAGE_GAP')}</div>
              </Card>
            </Col>
            <Col xs={12} lg={6}>
              <Card>
                <div className="card-value" style={{ color: '#ff4d4f' }}>
                  {summary.employeesInOvertime}
                </div>
                <div className="card-label">{t('ANNUALIZATION.DASHBOARD.IN_OVERTIME')}</div>
              </Card>
            </Col>
            <Col xs={12} lg={6}>
              <Card>
                <div className="card-value" style={{ color: '#faad14' }}>
                  {summary.employeesInDeficit}
                </div>
                <div className="card-label">{t('ANNUALIZATION.DASHBOARD.IN_DEFICIT')}</div>
              </Card>
            </Col>
          </Row>
        )}

        <div className="filters">
          <Input
            placeholder={t('GLOBAL.SEARCH')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            allowClear
            style={{ maxWidth: 300 }}
          />
          <Select
            allowClear
            placeholder={t('GLOBAL.STATUS')}
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 150 }}
          >
            <Select.Option value="ACTIVE">{t('ANNUALIZATION.STATUS.ACTIVE')}</Select.Option>
            <Select.Option value="EXITED">{t('ANNUALIZATION.STATUS.EXITED')}</Select.Option>
          </Select>
        </div>

        <Table
          dataSource={filteredAssignments}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 20 }}
          onRow={(record) => ({
            onClick: () => {
              const basePath = url.replace('/dashboard', '');
              history.push(`${basePath}/employee/${record.id}`);
            },
            style: { cursor: 'pointer' },
          })}
          locale={{ emptyText: t('GLOBAL.NO_DATA') }}
        />
      </Spin>
    </div>
  );
};

export default styled(DashboardPage)`
  padding: 25px;

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;

    h2 {
      margin: 0;
    }
  }

  .summary-cards {
    margin-bottom: 24px;

    .ant-card {
      text-align: center;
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

  .filters {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
  }

  .ant-table-row {
    &:hover {
      cursor: pointer;
    }
  }
`;
