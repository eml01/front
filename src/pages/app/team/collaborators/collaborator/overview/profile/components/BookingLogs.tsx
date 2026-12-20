import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IUser } from '@/types/user.model';
import { Empty, Spin, Table, Tag } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface BookingLog {
  id: string;
  status: string;
  agencyId: string;
  agencyName: string;
  agencyLogo: string | null;
  shiftStart: string | null;
  shiftEnd: string | null;
  plannedHours: number | null;
  actualHours: number | null;
  clockIn: string | null;
  clockOut: string | null;
  rating: number | null;
  bookedAt: string | null;
}

interface Props {
  className?: string;
  user?: IUser;
}

const STATUS_COLORS: { [key: string]: string } = {
  confirmed: 'blue',
  completed: 'green',
  no_show: 'red',
  cancelled_by_client: 'orange',
};

const BookingLogs: React.FC<Props> = ({ className, user }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const [loading, setLoading] = useState<boolean>(false);
  const [logs, setLogs] = useState<BookingLog[]>([]);

  useEffect(() => {
    if (!user?.recordId || !activeDepartment?.id) return;
    const cancelTokenSource = axios.CancelToken.source();
    setLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users/${user.recordId}/outsource-logs`, {
        params: { departmentId: activeDepartment.id },
        cancelToken: cancelTokenSource.token,
      })
      .then((res) => {
        setLogs(res.data.logs ?? []);
      })
      .catch((err) => {
        if (!axios.isCancel(err)) setLogs([]);
      })
      .finally(() => setLoading(false));
    return () => cancelTokenSource.cancel();
  }, [user?.recordId, activeDepartment?.id]);

  const fmtDateTime = (value: string | null) => (value ? moment(value).format('DD/MM/YYYY HH:mm') : '—');
  const fmtTime = (value: string | null) => (value ? moment(value).format('HH:mm') : '—');
  const fmtHours = (value: number | null) => (value !== null && value !== undefined ? `${value.toFixed(2)}h` : '—');

  const columns = [
    {
      title: t('OUTSOURCE.LOGS.AGENCY', 'Agence'),
      dataIndex: 'agencyName',
      key: 'agencyName',
      render: (name: string, record: BookingLog) => (
        <div className="agency-cell">
          {record.agencyLogo ? <img src={record.agencyLogo} alt={name} className="agency-logo" /> : null}
          <span>{name}</span>
        </div>
      ),
    },
    {
      title: t('OUTSOURCE.LOGS.SHIFT', 'Shift'),
      key: 'shift',
      render: (_: unknown, record: BookingLog) => (
        <div>
          <div>{fmtDateTime(record.shiftStart)}</div>
          <div className="muted">
            {fmtTime(record.shiftStart)} - {fmtTime(record.shiftEnd)}
          </div>
        </div>
      ),
    },
    {
      title: t('OUTSOURCE.LOGS.CLOCKING', 'Pointage'),
      key: 'clocking',
      render: (_: unknown, record: BookingLog) =>
        record.clockIn || record.clockOut ? (
          <div>
            {fmtTime(record.clockIn)} - {fmtTime(record.clockOut)}
          </div>
        ) : (
          <span className="muted">{t('OUTSOURCE.LOGS.NO_CLOCKING', 'Aucun pointage')}</span>
        ),
    },
    {
      title: t('OUTSOURCE.LOGS.PLANNED_HOURS', 'Heures prévues'),
      dataIndex: 'plannedHours',
      key: 'plannedHours',
      render: (value: number | null) => fmtHours(value),
    },
    {
      title: t('OUTSOURCE.LOGS.ACTUAL_HOURS', 'Heures réelles'),
      dataIndex: 'actualHours',
      key: 'actualHours',
      render: (value: number | null) => fmtHours(value),
    },
    {
      title: t('OUTSOURCE.LOGS.STATUS', 'Statut'),
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={STATUS_COLORS[status] || 'default'}>
          {t(`OUTSOURCE.LOGS.STATUS_${status.toUpperCase()}`, status)}
        </Tag>
      ),
    },
  ];

  return (
    <div className={className}>
      <Spin spinning={loading}>
        {logs.length === 0 && !loading ? (
          <Empty description={t('OUTSOURCE.LOGS.EMPTY', "Aucun shift géré par l'agence pour ce travailleur")} />
        ) : (
          <Table
            rowKey="id"
            dataSource={logs}
            columns={columns}
            pagination={{ pageSize: 20, hideOnSinglePage: true }}
            size="middle"
          />
        )}
      </Spin>
    </div>
  );
};

export default styled(BookingLogs)`
  .agency-cell {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .agency-logo {
    width: 24px;
    height: 24px;
    object-fit: contain;
    border-radius: 4px;
  }

  .muted {
    color: ${colors.grey};
    font-size: 12px;
  }
`;
