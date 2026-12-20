import AppContext from '@/pages/app/context';
import { ClosureDecision, IAnnualizationClosureRow, IAnnualizationConfig } from '@/types/annualization.model';
import { convertDecimalHourToTime, handleError } from '@/utils';
import { DownloadOutlined, ArrowLeftOutlined, FileExcelOutlined } from '@ant-design/icons';
import { Alert, Avatar, Button, Input, Popconfirm, Select, Spin, Table, Tag, message } from 'antd';
import axios from 'axios';
import { saveAs } from 'file-saver';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import ClosureDecisionSelect from './components/ClosureDecisionSelect';
import ClosureOvertimeDetail from './components/ClosureOvertimeDetail';
import ClosureSummaryBar from './components/ClosureSummaryBar';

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

const getInitials = (firstName?: string, lastName?: string): string => {
  return `${(firstName || '')[0] || ''}${(lastName || '')[0] || ''}`.toUpperCase();
};

const ClosurePage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { configId } = useParams() as { configId: string };
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [config, setConfig] = useState<IAnnualizationConfig | null>(null);
  const [rows, setRows] = useState<IAnnualizationClosureRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [batchDecision, setBatchDecision] = useState<ClosureDecision | undefined>(undefined);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [searchText, setSearchText] = useState('');
  const [balanceFilter, setBalanceFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    fetchData();
  }, [configId, activeDepartmentId]);

  const fetchData = async () => {
    if (!activeDepartmentId || !configId) return;
    setLoading(true);
    try {
      const [configRes, closuresRes] = await Promise.all([
        axios.get(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}`, {
          params: { departmentId: activeDepartmentId },
        }),
        axios.get(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}/closures`, {
          params: { departmentId: activeDepartmentId, limit: 10000 },
        }),
      ]);
      const configData = configRes.data?.data || configRes.data;
      setConfig(configData);
      const rawClosures = closuresRes.data?.data || closuresRes.data;
      setRows(Array.isArray(rawClosures) ? rawClosures : []);
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const onGenerate = () => {
    setGenerating(true);
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}/closures/generate`,
        { departmentId: activeDepartmentId },
      )
      .then(() => {
        message.success(t('ANNUALIZATION.CLOSURE.GENERATED'));
        fetchData();
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setGenerating(false);
      });
  };

  const onDecide = (closureId: string, decision: ClosureDecision, partialHours?: number) => {
    const payload: any = { decision, departmentId: activeDepartmentId };
    if (decision === 'partial_pay' && partialHours != null) {
      payload.partial_hours = partialHours;
    }
    axios
      .put(
        `${process.env.REACT_APP_API_URL}/v3/annualization/closures/${closureId}/decide`,
        payload,
      )
      .then(() => {
        setRows((prev) =>
          prev.map((row) => (row.id === closureId ? { ...row, decision, partialHours } : row)),
        );
        message.success(t('ANNUALIZATION.CLOSURE.DECISION_SAVED'));
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onCancel = (closureId: string) => {
    axios
      .delete(
        `${process.env.REACT_APP_API_URL}/v3/annualization/closures/${closureId}`,
        { data: { departmentId: activeDepartmentId } },
      )
      .then(() => {
        message.success(t('ANNUALIZATION.CLOSURE.CANCEL_SUCCESS'));
        fetchData();
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onValidate = (closureId: string) => {
    axios
      .put(
        `${process.env.REACT_APP_API_URL}/v3/annualization/closures/${closureId}/validate`,
        { departmentId: activeDepartmentId },
      )
      .then(() => {
        message.success(t('ANNUALIZATION.CLOSURE.VALIDATED'));
        fetchData();
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onApplyBatch = () => {
    if (!batchDecision || selectedRowKeys.length === 0) return;
    const promises = selectedRowKeys.map((closureId) =>
      axios.put(
        `${process.env.REACT_APP_API_URL}/v3/annualization/closures/${closureId}/decide`,
        { decision: batchDecision, departmentId: activeDepartmentId },
      ),
    );
    Promise.all(promises)
      .then(() => {
        message.success(t('ANNUALIZATION.CLOSURE.BATCH_SAVED'));
        setSelectedRowKeys([]);
        setBatchDecision(undefined);
        fetchData();
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onValidateAll = () => {
    const toValidate = selectedRowKeys.filter((key) => {
      const row = rows.find((r) => r.id === key);
      return row && row.decision && row.decision !== 'pending' && row.status === 'pending';
    });
    if (toValidate.length === 0) return;
    const promises = toValidate.map((closureId) =>
      axios.put(
        `${process.env.REACT_APP_API_URL}/v3/annualization/closures/${closureId}/validate`,
        { departmentId: activeDepartmentId },
      ),
    );
    Promise.all(promises)
      .then(() => {
        message.success(t('ANNUALIZATION.CLOSURE.VALIDATED'));
        setSelectedRowKeys([]);
        fetchData();
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const getEmployeeName = (row: IAnnualizationClosureRow) => {
    if (row.employee) {
      return `${row.employee.firstName || ''} ${row.employee.lastName || ''}`.trim();
    }
    return '';
  };

  // Filtered rows
  const filteredRows = useMemo(() => {
    let result = rows;
    if (searchText) {
      const lower = searchText.toLowerCase();
      result = result.filter((row) => getEmployeeName(row).toLowerCase().includes(lower));
    }
    if (balanceFilter === 'positive') {
      result = result.filter((row) => row.finalBalance > 0);
    } else if (balanceFilter === 'negative') {
      result = result.filter((row) => row.finalBalance < 0);
    }
    if (statusFilter === 'pending') {
      result = result.filter((row) => row.status === 'pending');
    } else if (statusFilter === 'validated') {
      result = result.filter((row) => row.status === 'validated');
    } else if (statusFilter === 'exported') {
      result = result.filter((row) => row.status === 'exported');
    }
    return result;
  }, [rows, searchText, balanceFilter, statusFilter]);

  // CSV export
  const onExportCsv = () => {
    const BOM = '\uFEFF';
    const SEP = ';';
    const header = [
      t('GLOBAL.NAME'),
      t('ANNUALIZATION.CLOSURE.ANNUAL_QUOTA'),
      t('ANNUALIZATION.CLOSURE.HOURS_CUMULATED'),
      t('ANNUALIZATION.CLOSURE.FINAL_BALANCE'),
      t('ANNUALIZATION.CLOSURE.HS25_HOURS'),
      t('ANNUALIZATION.CLOSURE.HS50_HOURS'),
      t('ANNUALIZATION.CLOSURE.DECISION'),
      t('ANNUALIZATION.CLOSURE.STATUS'),
    ].join(SEP);

    const csvRows = rows.map((row) => {
      return [
        getEmployeeName(row),
        formatTime(row.prorataQuota),
        formatTime(row.totalWorked),
        formatSignedTime(row.finalBalance),
        row.hs25Hours != null && row.hs25Hours > 0 ? formatTime(row.hs25Hours) : '-',
        row.hs50Hours != null && row.hs50Hours > 0 ? formatTime(row.hs50Hours) : '-',
        t(`ANNUALIZATION.CLOSURE.DECISIONS.${row.decision === 'pay' ? 'pay_overtime' : row.decision === 'carry' ? 'carry_forward' : row.decision}`),
        t(`ANNUALIZATION.CLOSURE.STATUSES.${row.status || 'pending'}`),
      ].join(SEP);
    });

    const csv = BOM + [header, ...csvRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const name = (config?.name || 'cloture').replace(/\s+/g, '_');
    saveAs(blob, `cloture_${name}.csv`);
  };

  const onExportBackend = (format: 'silae' | 'excel') => {
    const validatedRows = rows.filter((r) => r.status === 'validated' || r.status === 'exported');
    if (validatedRows.length === 0) {
      message.warning(t('ANNUALIZATION.CLOSURE.EXPORT_NO_VALIDATED'));
      return;
    }
    axios
      .post(
        `${process.env.REACT_APP_API_URL}/v3/annualization/closures/export`,
        { format, departmentId: activeDepartmentId },
        { responseType: 'blob' },
      )
      .then((response) => {
        const ext = format === 'excel' ? 'xlsx' : 'csv';
        const name = (config?.name || 'cloture').replace(/\s+/g, '_');
        saveAs(response.data, `cloture_${name}_${format}.${ext}`);
        message.success(t('ANNUALIZATION.CLOSURE.EXPORT_SUCCESS'));
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const columns = [
    {
      title: t('GLOBAL.NAME'),
      key: 'employeeName',
      render: (_: any, record: IAnnualizationClosureRow) => {
        const name = getEmployeeName(record);
        const initials = getInitials(record.employee?.firstName, record.employee?.lastName);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Avatar size="small" style={{ backgroundColor: '#00A651', fontSize: 12 }}>
              {initials}
            </Avatar>
            <span>{name}</span>
          </div>
        );
      },
      sorter: (a: IAnnualizationClosureRow, b: IAnnualizationClosureRow) =>
        getEmployeeName(a).localeCompare(getEmployeeName(b)),
    },
    {
      title: t('ANNUALIZATION.CLOSURE.ANNUAL_QUOTA'),
      dataIndex: 'prorataQuota',
      key: 'prorataQuota',
      render: (value: number) => formatTime(value),
    },
    {
      title: t('ANNUALIZATION.CLOSURE.HOURS_CUMULATED'),
      dataIndex: 'totalWorked',
      key: 'totalWorked',
      render: (value: number) => formatTime(value),
    },
    {
      title: t('ANNUALIZATION.CLOSURE.ASSIMILATED'),
      key: 'totalAssimilated',
      render: (_: any, record: IAnnualizationClosureRow) => {
        const val = record.totalAssimilated;
        return val != null && val > 0 ? formatTime(val) : '-';
      },
    },
    {
      title: t('ANNUALIZATION.CLOSURE.TOTAL_EFFECTIVE'),
      key: 'totalEffective',
      render: (_: any, record: IAnnualizationClosureRow) => {
        const total = (record.totalWorked || 0) + (record.totalAssimilated || 0);
        return <strong>{formatTime(total)}</strong>;
      },
    },
    {
      title: t('ANNUALIZATION.CLOSURE.FINAL_BALANCE'),
      dataIndex: 'finalBalance',
      key: 'finalBalance',
      sorter: (a: IAnnualizationClosureRow, b: IAnnualizationClosureRow) =>
        (a.finalBalance || 0) - (b.finalBalance || 0),
      render: (value: number) => {
        if (value == null) return '-';
        const color = value > 0 ? '#52c41a' : value < 0 ? '#ff4d4f' : undefined;
        return (
          <span style={{ color, fontWeight: 700 }}>
            {formatSignedTime(value)}
          </span>
        );
      },
    },
    {
      title: t('ANNUALIZATION.CLOSURE.FLUSH_TOTAL'),
      key: 'flushTotal',
      render: (_: any, record: IAnnualizationClosureRow) => {
        const val = record.flushTotal ?? ((record.hs25Hours || 0) + (record.hs50Hours || 0));
        return val > 0 ? formatTime(val) : '-';
      },
    },
    {
      title: t('ANNUALIZATION.CLOSURE.DECISION'),
      key: 'decision',
      width: 220,
      render: (_: any, record: IAnnualizationClosureRow) => (
        <ClosureDecisionSelect closure={record} onDecide={onDecide} />
      ),
    },
    {
      title: t('ANNUALIZATION.CLOSURE.STATUS'),
      dataIndex: 'status',
      key: 'closureStatus',
      render: (value: string) => {
        const color = value === 'validated' ? 'green' : value === 'exported' ? 'blue' : 'default';
        return <Tag color={color}>{t(`ANNUALIZATION.CLOSURE.STATUSES.${value || 'pending'}`)}</Tag>;
      },
    },
    {
      title: t('GLOBAL.ACTIONS'),
      key: 'actions',
      width: 200,
      render: (_: any, record: IAnnualizationClosureRow) => (
        <div style={{ display: 'flex', gap: 8 }}>
          {record.decision && record.decision !== 'pending' && record.status === 'pending' && (
            <Popconfirm
              title={t('ANNUALIZATION.CLOSURE.CONFIRM_VALIDATE')}
              onConfirm={() => onValidate(record.id)}
              okText={t('GLOBAL.YES')}
              cancelText={t('GLOBAL.NO')}
            >
              <Button size="small" type="primary">
                {t('ANNUALIZATION.CLOSURE.VALIDATE')}
              </Button>
            </Popconfirm>
          )}
          {record.status === 'validated' && (
            <Popconfirm
              title={t('ANNUALIZATION.CLOSURE.CONFIRM_CANCEL')}
              onConfirm={() => onCancel(record.id)}
              okText={t('GLOBAL.YES')}
              cancelText={t('GLOBAL.NO')}
            >
              <Button size="small" danger>
                {t('ANNUALIZATION.CLOSURE.CANCEL')}
              </Button>
            </Popconfirm>
          )}
        </div>
      ),
    },
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (keys: React.Key[]) => setSelectedRowKeys(keys as string[]),
    getCheckboxProps: (record: IAnnualizationClosureRow) => ({
      disabled: record.status === 'validated' || record.status === 'exported',
    }),
  };

  return (
    <div className={className}>
      {/* Header */}
      <div className="header">
        <div>
          <h2>{t('ANNUALIZATION.CLOSURE.TITLE')}</h2>
          {config && (
            <div className="subtitle">
              {config.name} | {t('ANNUALIZATION.CLOSURE.SUBTITLE', {
                start: moment(config.periodStart).format('DD/MM/YYYY'),
                end: moment(config.periodEnd).format('DD/MM/YYYY'),
              })}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button icon={<DownloadOutlined />} onClick={onExportCsv} disabled={rows.length === 0}>
            {t('ANNUALIZATION.CLOSURE.EXPORT_CSV')}
          </Button>
          <Button icon={<FileExcelOutlined />} onClick={() => onExportBackend('excel')} disabled={rows.length === 0}>
            {t('ANNUALIZATION.CLOSURE.EXPORT_EXCEL')}
          </Button>
          {rows.length === 0 && (
            <Button type="primary" onClick={onGenerate} loading={generating}>
              {t('ANNUALIZATION.CLOSURE.GENERATE')}
            </Button>
          )}
          <Button icon={<ArrowLeftOutlined />} onClick={() => history.goBack()}>
            {t('GLOBAL.BACK')}
          </Button>
        </div>
      </div>

      {/* Warning banner */}
      <Alert
        type="warning"
        showIcon
        message={t('ANNUALIZATION.CLOSURE.WARNING_BANNER')}
        className="warning-banner"
      />

      {/* Filters */}
      <div className="filters-row">
        <Input.Search
          placeholder={t('GLOBAL.SEARCH')}
          allowClear
          onChange={(e) => setSearchText(e.target.value)}
          style={{ width: 250 }}
        />
        <Select
          value={balanceFilter}
          onChange={setBalanceFilter}
          style={{ width: 180 }}
        >
          <Select.Option value="all">{t('GLOBAL.ALL')}</Select.Option>
          <Select.Option value="positive">{t('ANNUALIZATION.CLOSURE.BALANCE_POSITIVE')}</Select.Option>
          <Select.Option value="negative">{t('ANNUALIZATION.CLOSURE.BALANCE_NEGATIVE')}</Select.Option>
        </Select>
        <Select
          value={statusFilter}
          onChange={setStatusFilter}
          style={{ width: 180 }}
        >
          <Select.Option value="all">{t('GLOBAL.ALL')}</Select.Option>
          <Select.Option value="pending">{t('ANNUALIZATION.CLOSURE.STATUSES.pending')}</Select.Option>
          <Select.Option value="validated">{t('ANNUALIZATION.CLOSURE.STATUSES.validated')}</Select.Option>
          <Select.Option value="exported">{t('ANNUALIZATION.CLOSURE.STATUSES.exported')}</Select.Option>
        </Select>
      </div>

      {/* Batch actions */}
      {selectedRowKeys.length > 0 && (
        <div className="batch-actions">
          <span>
            {t('ANNUALIZATION.CLOSURE.SELECTED', { count: selectedRowKeys.length })}
          </span>
          <Select
            placeholder={t('ANNUALIZATION.CLOSURE.BATCH_DECISION')}
            value={batchDecision}
            onChange={setBatchDecision}
            style={{ width: 200 }}
          >
            <Select.Option value="pay_overtime">
              {t('ANNUALIZATION.CLOSURE.DECISIONS.pay_overtime')}
            </Select.Option>
            <Select.Option value="carry_forward">
              {t('ANNUALIZATION.CLOSURE.DECISIONS.carry_forward')}
            </Select.Option>
            <Select.Option value="reset">
              {t('ANNUALIZATION.CLOSURE.DECISIONS.reset')}
            </Select.Option>
            <Select.Option value="partial_pay">
              {t('ANNUALIZATION.CLOSURE.DECISIONS.partial_pay')}
            </Select.Option>
          </Select>
          <Button onClick={onApplyBatch} disabled={!batchDecision}>
            {t('GLOBAL.APPLY')}
          </Button>
          <Button type="primary" onClick={onValidateAll}>
            {t('ANNUALIZATION.CLOSURE.VALIDATE_ALL')}
          </Button>
        </div>
      )}

      <Spin spinning={loading}>
        <Table
          dataSource={filteredRows}
          columns={columns}
          rowKey="id"
          rowSelection={rowSelection}
          pagination={false}
          scroll={{ x: 1200 }}
          locale={{ emptyText: t('GLOBAL.NO_DATA') }}
          expandable={{
            expandedRowRender: (record: IAnnualizationClosureRow) => (
              <ClosureOvertimeDetail closure={record} config={config} />
            ),
            rowExpandable: (record: IAnnualizationClosureRow) =>
              (record.hs25Hours || 0) > 0 || (record.hs50Hours || 0) > 0 || (record.flushTotal || 0) > 0,
          }}
        />
      </Spin>

      {rows.length > 0 && <ClosureSummaryBar rows={rows} />}
    </div>
  );
};

export default styled(ClosurePage)`
  padding: 25px;

  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 20px;
    flex-wrap: wrap;
    gap: 12px;

    h2 {
      margin: 0;
    }

    .subtitle {
      color: rgba(0, 0, 0, 0.45);
      font-size: 13px;
      margin-top: 4px;
    }
  }

  .warning-banner {
    margin-bottom: 16px;
  }

  .filters-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }

  .batch-actions {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
    padding: 10px 16px;
    background: #f0f5ff;
    border-radius: 6px;
  }

`;
