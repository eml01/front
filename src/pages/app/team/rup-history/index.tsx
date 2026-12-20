import { getRupHistory, IRupHistoryItem } from '@/api/rup';
import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { handleError, isCountry } from '@/utils';
import { Button, Table, Tag, Tooltip } from 'antd';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const AppTeamRupHistoryPage: React.FC<{ className?: string }> = ({ className }) => {
  const {
    state: { activeDepartment, activeDepartmentId },
  } = useContext(AppContext);
  const { t } = useTranslation();
  const [rupHistory, setRupHistory] = useState<IRupHistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [downloadingIds, setDownloadingIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (activeDepartmentId && isCountry(activeDepartment!, ['FR'])) {
      loadHistory();
    }
  }, [activeDepartmentId, activeDepartment]);

  const loadHistory = async () => {
    if (!activeDepartmentId) {
      return;
    }

    setLoading(true);
    try {
      const history = await getRupHistory(activeDepartmentId);
      setRupHistory(history);
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const onDownload = (item: IRupHistoryItem) => {
    window.open(item.cdn_url, '_blank');
  };

  if (!isCountry(activeDepartment!, ['FR'])) {
    return (
      <ContainerView>
        <Helmet>
          <title>{t('USERS.RUP.HISTORY_TITLE')} - Shyfter</title>
        </Helmet>
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <p>{t('USERS.RUP.ONLY_FRANCE')}</p>
        </div>
      </ContainerView>
    );
  }

  const columns = [
    {
      title: t('USERS.RUP.EXPORT_DATE'),
      dataIndex: 'export_date',
      key: 'export_date',
      render: (date: string) => moment(date).format('DD/MM/YYYY HH:mm'),
      sorter: (a: IRupHistoryItem, b: IRupHistoryItem) => moment(a.export_date).unix() - moment(b.export_date).unix(),
      defaultSortOrder: 'descend' as const,
    },
    {
      title: t('USERS.RUP.EMPLOYEES_COUNT'),
      dataIndex: 'employees_count',
      key: 'employees_count',
      render: (count: number) => (
        <Tag color="blue">
          {count} {t('GLOBAL.STAFF_MEMBERS')}
        </Tag>
      ),
    },
    {
      title: t('USERS.RUP.EXPORTED_BY'),
      dataIndex: 'exported_by_name',
      key: 'exported_by_name',
      render: (_: string, record: IRupHistoryItem) => (
        <div>
          <div>{record.exported_by_name}</div>
          <div style={{ fontSize: '12px', color: '#999' }}>{record.exported_by_email}</div>
        </div>
      ),
    },
    {
      title: t('USERS.RUP.FILENAME'),
      dataIndex: 'filename',
      key: 'filename',
      ellipsis: true,
    },
    {
      title: t('GLOBAL.ACTIONS'),
      key: 'actions',
      render: (_: any, record: IRupHistoryItem) => (
        <Tooltip title={t('USERS.RUP.DOWNLOAD_TOOLTIP')}>
          <Button
            type="link"
            icon={<i className="icon-download" />}
            loading={downloadingIds.has(record.id)}
            onClick={() => onDownload(record)}
            disabled={!record.cdn_url && downloadingIds.has(record.id)}
          >
            {t('GLOBAL.DOWNLOAD')}
          </Button>
        </Tooltip>
      ),
    },
  ];

  return (
    <ContainerView className={className}>
      <Helmet>
        <title>{t('USERS.RUP.HISTORY_TITLE')} - Shyfter</title>
      </Helmet>
      <TableView>
        <div style={{ padding: '25px' }}>
          <div style={{ marginBottom: '24px' }}>
            <h2>{t('USERS.RUP.HISTORY_TITLE')}</h2>
            <p style={{ color: '#666', marginTop: '8px' }}>{t('USERS.RUP.HISTORY_DESCRIPTION')}</p>
          </div>
          <Table
            columns={columns}
            dataSource={rupHistory}
            rowKey="id"
            loading={loading}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (total) => `${total} ${t('USERS.RUP.EXPORTS')}`,
            }}
            locale={{
              emptyText: t('USERS.RUP.NO_EXPORTS'),
            }}
          />
        </div>
      </TableView>
    </ContainerView>
  );
};

export default styled(AppTeamRupHistoryPage)``;
