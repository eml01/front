import { useAppState } from '@/hooks/use-app-state';
import { Alert, Drawer, Empty, Spin, Table, Tag, Tooltip } from 'antd';
import moment from 'moment';
import React, { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { LightspeedImportLog, LightspeedImportLogStatus } from '../api';
import { useLightspeedImportLogs } from '../hooks';

type LightspeedLogsDrawerProps = {
  visible: boolean;
  onClose: () => void;
};

const STATUS_COLORS: Record<LightspeedImportLogStatus, string> = {
  processed: 'green',
  failed: 'red',
  received: 'gold',
};

const LightspeedLogsDrawer: FC<LightspeedLogsDrawerProps> = ({ visible, onClose }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { activeDepartmentId } = useAppState();
  const { logs, lastReceivedAt, loading } = useLightspeedImportLogs(activeDepartmentId, visible);

  const statusLabel = (status: LightspeedImportLogStatus) =>
    t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.STATUS.${status.toUpperCase()}`);

  // Most recent report date first (fallback to reception time when equal/missing).
  const sortedLogs = [...logs].sort((a, b) => {
    const dateA = a.report_date ? new Date(a.report_date).getTime() : 0;
    const dateB = b.report_date ? new Date(b.report_date).getTime() : 0;
    if (dateB !== dateA) return dateB - dateA;
    const receivedA = a.received_at ? new Date(a.received_at).getTime() : 0;
    const receivedB = b.received_at ? new Date(b.received_at).getTime() : 0;
    return receivedB - receivedA;
  });

  const columns = [
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.COL_DATE'),
      dataIndex: 'report_date',
      key: 'report_date',
      // eslint-disable-next-line react/display-name
      render: (value: string | null, record: LightspeedImportLog) => (
        <div>
          <div>{value ? moment(value).format('DD/MM/YYYY') : '-'}</div>
          {record.received_at && (
            <div style={{ fontSize: 11, color: '#999' }}>
              {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.RECEIVED_AT')}{' '}
              {moment(record.received_at).format('DD/MM HH:mm')}
            </div>
          )}
        </div>
      ),
    },
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.COL_SCOPE'),
      dataIndex: 'scope',
      key: 'scope',
    },
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.COL_STATUS'),
      dataIndex: 'status',
      key: 'status',
      // eslint-disable-next-line react/display-name
      render: (status: LightspeedImportLogStatus, record: LightspeedImportLog) => (
        <Tag color={STATUS_COLORS[status]}>
          {record.error ? <Tooltip title={record.error}>{statusLabel(status)}</Tooltip> : statusLabel(status)}
        </Tag>
      ),
    },
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.COL_AMOUNT'),
      dataIndex: 'amount',
      key: 'amount',
      align: 'right' as const,
      render: (amount: number | null) =>
        amount != null
          ? `${amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
          : '-',
    },
  ];

  return (
    <Drawer
      title={t('SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.TITLE')}
      placement="right"
      width={520}
      onClose={onClose}
      visible={visible}
      destroyOnClose
    >
      <Spin spinning={loading}>
        {lastReceivedAt && (
          <Alert
            type="success"
            showIcon
            style={{ marginBottom: 16, backgroundColor: '#d9f7be', borderColor: '#b7eb8f' }}
            message={`${t('SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.LAST_RECEIVED')} ${moment(
              lastReceivedAt,
            ).format('DD/MM/YYYY HH:mm')}`}
          />
        )}
        {logs.length === 0 && !loading ? (
          <Empty description={t('SETTINGS.INSIGHTS.DAILY_TURNOVER.IMPORT_LOGS.EMPTY')} />
        ) : (
          <Table
            rowKey="id"
            size="small"
            columns={columns}
            dataSource={sortedLogs}
            pagination={{ pageSize: 15, hideOnSinglePage: true }}
          />
        )}
      </Spin>
    </Drawer>
  );
};

export default LightspeedLogsDrawer;
