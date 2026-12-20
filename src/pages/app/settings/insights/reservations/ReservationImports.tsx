import { Button, Table, Tag, Tooltip } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import moment from 'moment';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ReservationImportLog, useRerunReservationImport, useReservationImports } from './api';

interface Props {
  className?: string;
}

const statusColors: Record<string, string> = {
  success: 'green',
  failed: 'red',
  running: 'blue',
};

/** Réservation de tables > Imports: the runs of the reservation-tool imports (last 90 days). */
const ReservationImports: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const { logs, loading, refreshing, refresh } = useReservationImports();
  const { rerunImport, isRerunning } = useRerunReservationImport();

  const renderStatus = (status: string, log: ReservationImportLog) => {
    const tag = (
      <Tag color={statusColors[status] ?? 'default'}>
        {t(`SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.STATUS.${status.toUpperCase()}`, { defaultValue: status })}
      </Tag>
    );
    return log.error ? <Tooltip title={log.error}>{tag}</Tooltip> : tag;
  };

  const renderError = (error: string | null) => (error ? <Tooltip title={error}>{error}</Tooltip> : '');

  const columns: ColumnsType<ReservationImportLog> = [
    {
      title: t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.COL_STARTED'),
      dataIndex: 'started_at',
      key: 'started_at',
      render: (value: string | null) => (value ? moment(value).format('L LT') : '-'),
    },
    {
      title: t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.COL_TRIGGER'),
      dataIndex: 'trigger',
      key: 'trigger',
      render: (trigger: string) =>
        t(`SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.TRIGGER.${trigger.toUpperCase()}`, { defaultValue: trigger }),
    },
    {
      title: t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.COL_PERIOD'),
      key: 'period',
      render: (_: unknown, log) => `${moment(log.period_from).format('L')} - ${moment(log.period_to).format('L')}`,
    },
    {
      title: t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.COL_STATUS'),
      dataIndex: 'status',
      key: 'status',
      render: renderStatus,
    },
    {
      title: t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.COL_BOOKINGS'),
      dataIndex: 'bookings',
      key: 'bookings',
      align: 'right',
    },
    {
      title: t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.COL_COVERS'),
      dataIndex: 'covers',
      key: 'covers',
      align: 'right',
    },
    {
      title: t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.COL_ERROR'),
      dataIndex: 'error',
      key: 'error',
      ellipsis: true,
      render: renderError,
    },
  ];

  return (
    <div className={className}>
      <div className="imports-toolbar">
        <p>{t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.HELP')}</p>
        <div>
          <Button onClick={() => refresh()} loading={refreshing && !loading}>
            {t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.REFRESH')}
          </Button>
          <Button type="primary" onClick={() => rerunImport()} loading={isRerunning}>
            {t('SETTINGS.INSIGHTS.RESERVATIONS.IMPORTS.RERUN')}
          </Button>
        </div>
      </div>
      <Table<ReservationImportLog>
        rowKey="id"
        size="small"
        loading={loading}
        columns={columns}
        dataSource={logs}
        pagination={{ pageSize: 25, hideOnSinglePage: true }}
      />
    </div>
  );
};

export default styled(ReservationImports)`
  .imports-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    margin-bottom: 12px;

    p {
      margin: 0;
      color: #6b7280;
    }

    > div {
      display: flex;
      gap: 8px;
    }
  }
`;
