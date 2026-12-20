import AppContext from '@/pages/app/context';
import { IAnnualizationConfig } from '@/types/annualization.model';
import { handleError } from '@/utils';
import { Button, Popconfirm, Spin, Table, Tag } from 'antd';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
}

const ConfigListPage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { url } = useRouteMatch();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [configs, setConfigs] = useState<IAnnualizationConfig[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchConfigs();
  }, [activeDepartmentId]);

  const fetchConfigs = () => {
    if (!activeDepartmentId) return;
    setLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/annualization/configs`, {
        params: { departmentId: activeDepartmentId },
      })
      .then(({ data }) => {
        const result = data?.data || data;
        setConfigs(Array.isArray(result) ? result : []);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const onDelete = (configId: string) => {
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/annualization/configs/${configId}`, {
        data: { departmentId: activeDepartmentId },
      })
      .then(() => {
        fetchConfigs();
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const statusColors: Record<string, string> = {
    ACTIVE: 'green',
    CLOSED: 'default',
    DRAFT: 'orange',
    active: 'green',
    closed: 'default',
    draft: 'orange',
  };

  const columns = [
    {
      title: t('GLOBAL.NAME'),
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: t('ANNUALIZATION.CONFIG.CALCULATION_BASE'),
      dataIndex: 'calculationBase',
      key: 'calculationBase',
      render: (value: string) => value ? t(`ANNUALIZATION.CONFIG.CALCULATION_BASES.${value}`) : '-',
    },
    {
      title: t('ANNUALIZATION.CONFIG.REFERENCE_PERIOD'),
      key: 'period',
      render: (_: any, record: IAnnualizationConfig) => {
        const start = record.periodStart;
        const end = record.periodEnd;
        if (!start || !end) return '-';
        return `${moment(start).format('DD/MM/YYYY')} - ${moment(end).format('DD/MM/YYYY')}`;
      },
    },
    {
      title: t('ANNUALIZATION.CONFIG.REFERENCE_HOURS'),
      dataIndex: 'referenceHours',
      key: 'referenceHours',
      render: (value: number) => value != null ? `${value}h` : '-',
    },
    {
      title: t('ANNUALIZATION.CONFIG.WEEKLY_LOW'),
      dataIndex: 'weeklyLow',
      key: 'weeklyLow',
      render: (value: number) => value != null ? `${value}h` : '-',
    },
    {
      title: t('GLOBAL.STATUS'),
      key: 'status',
      render: (_: any, record: IAnnualizationConfig) => {
        const now = moment();
        const end = record.periodEnd ? moment(record.periodEnd) : null;
        let status = 'ACTIVE';
        if (!end) {
          status = 'DRAFT';
        } else if (end.isBefore(now, 'day')) {
          status = 'CLOSED';
        }
        return (
          <Tag color={statusColors[status] || 'default'}>{t(`ANNUALIZATION.STATUS.${status}`)}</Tag>
        );
      },
    },
    {
      title: t('ANNUALIZATION.CONFIG.ASSIGNED_EMPLOYEES'),
      key: 'assignmentsCount',
      render: (_: any, record: IAnnualizationConfig) =>
        (record as any).assignmentsCount ?? (record as any).assignments_count ?? 0,
    },
    {
      title: t('GLOBAL.ACTIONS'),
      key: 'actions',
      render: (_: any, record: IAnnualizationConfig) => (
        <div style={{ display: 'flex', gap: 8 }}>
          <Button size="small" onClick={() => history.push(`${url}/${record.id}/edit`)}>
            {t('GLOBAL.EDIT')}
          </Button>
          <Button size="small" onClick={() => history.push(`${url}/${record.id}/employees`)}>
            {t('ANNUALIZATION.CONFIG.MANAGE_EMPLOYEES')}
          </Button>
          {record.periodEnd && moment(record.periodEnd).isSameOrAfter(moment(), 'day') && (
            <Button size="small" onClick={() => history.push(`${url}/${record.id}/closure`)}>
              {t('ANNUALIZATION.CLOSURE.TITLE')}
            </Button>
          )}
          <Popconfirm
            title={t('GLOBAL.SURE_TO_DELETE')}
            onConfirm={() => onDelete(record.id)}
            okText={t('GLOBAL.YES')}
            cancelText={t('GLOBAL.NO')}
          >
            <Button size="small" danger>
              {t('GLOBAL.DELETE')}
            </Button>
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className={className}>
      <div className="header">
        <h2>{t('ANNUALIZATION.CONFIG.TITLE')}</h2>
        <Button type="primary" onClick={() => history.push(`${url}/new`)}>
          {t('ANNUALIZATION.CONFIG.CREATE')}
        </Button>
      </div>
      <Spin spinning={loading}>
        <Table
          dataSource={configs}
          columns={columns}
          rowKey="id"
          pagination={false}
          locale={{ emptyText: t('GLOBAL.NO_DATA') }}
        />
      </Spin>
    </div>
  );
};

export default styled(ConfigListPage)`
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
`;
