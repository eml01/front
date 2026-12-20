import AppContext from '@/pages/app/context';
import { IAnnualizationClosureRow } from '@/types/annualization.model';
import { handleError } from '@/utils';
import { Card, Table, Tag } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ClosureBalanceCard from '../../config/components/ClosureBalanceCard';

const LEGACY_DECISION_MAP: Record<string, string> = { pay: 'pay_overtime', carry: 'carry_forward' };
const mapDecision = (d: string) => LEGACY_DECISION_MAP[d] || d;

interface Props {
  assignmentId: string;
  refreshKey?: number;
}

const DECISION_TAG_COLORS: Record<string, string> = {
  pay_overtime: 'green',
  carry_forward: 'blue',
  reset: 'default',
  partial_pay: 'orange',
  pending: 'default',
};

const ClosureHistorySection: React.FC<Props> = ({ assignmentId, refreshKey }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [closures, setClosures] = useState<IAnnualizationClosureRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!assignmentId || !activeDepartmentId) return;
    setLoading(true);
    axios
      .get(
        `${process.env.REACT_APP_API_URL}/v3/annualization/assignments/${assignmentId}/closures`,
        { params: { departmentId: activeDepartmentId } },
      )
      .then((res) => {
        const data = res.data?.data || res.data;
        setClosures(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [assignmentId, activeDepartmentId, refreshKey]);

  if (!loading && closures.length === 0) return null;

  const columns = [
    {
      title: t('ANNUALIZATION.EMPLOYEE.PERIOD_LABEL'),
      key: 'period',
      render: (_: any, record: IAnnualizationClosureRow) => {
        const start = record.periodStart ? moment(record.periodStart).format('DD/MM/YYYY') : '-';
        const end = record.periodEnd ? moment(record.periodEnd).format('DD/MM/YYYY') : '-';
        return `${start} - ${end}`;
      },
    },
    {
      title: t('ANNUALIZATION.CLOSURE.CLOSURE_TYPE'),
      dataIndex: 'closureType',
      key: 'closureType',
      render: (value: string) =>
        value ? t(`ANNUALIZATION.CLOSURE.CLOSURE_TYPES.${value}`) : '-',
    },
    {
      title: t('ANNUALIZATION.CLOSURE.FINAL_BALANCE'),
      dataIndex: 'finalBalance',
      key: 'finalBalance',
      render: (value: number) => {
        if (value == null) return '-';
        const color = value > 0 ? '#52c41a' : value < 0 ? '#ff4d4f' : undefined;
        const abs = Math.abs(value);
        let hours = Math.floor(abs);
        let minutes = Math.round((abs - hours) * 60);
        if (minutes === 60) { hours += 1; minutes = 0; }
        const sign = value > 0 ? '+' : value < 0 ? '-' : '';
        return (
          <span style={{ color, fontWeight: 700 }}>
            {`${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`}
          </span>
        );
      },
    },
    {
      title: t('ANNUALIZATION.CLOSURE.DECISION'),
      dataIndex: 'decision',
      key: 'decision',
      render: (value: string) => (
        <Tag color={DECISION_TAG_COLORS[mapDecision(value)] || 'default'}>
          {t(`ANNUALIZATION.CLOSURE.DECISIONS.${mapDecision(value)}`)}
        </Tag>
      ),
    },
    {
      title: t('ANNUALIZATION.CLOSURE.STATUS'),
      dataIndex: 'status',
      key: 'status',
      render: (value: string) => {
        const color = value === 'validated' ? 'green' : value === 'exported' ? 'blue' : 'default';
        return <Tag color={color}>{t(`ANNUALIZATION.CLOSURE.STATUSES.${value || 'pending'}`)}</Tag>;
      },
    },
  ];

  return (
    <Card title={t('ANNUALIZATION.CLOSURE.HISTORY_TITLE')} style={{ marginBottom: 24 }}>
      <Table
        dataSource={closures}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={false}
        locale={{ emptyText: t('ANNUALIZATION.CLOSURE.HISTORY_EMPTY') }}
        expandable={{
          expandedRowRender: (record: IAnnualizationClosureRow) => (
            <ClosureBalanceCard closure={record} />
          ),
        }}
      />
    </Card>
  );
};

export default ClosureHistorySection;
