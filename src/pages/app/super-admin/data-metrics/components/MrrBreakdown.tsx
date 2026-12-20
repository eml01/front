import colors from '@/styles/colors';
import { formatPrice } from '@/utils';
import { DownloadOutlined } from '@ant-design/icons';
import { Button, Modal, Select, Spin, Table } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import moment from 'moment/moment';
import React, { FC, useCallback, useMemo, useState } from 'react';
import styled from 'styled-components';
import { exportAllMrrBreakdown, getMrrBreakdownActivities } from '../api';
import { useMrrBreakdown } from '../hooks';
import { V4MrrBreakdownActivity, V4MrrBreakdownResponse } from '../types';

type MrrBreakdownProps = {
  className?: string;
};

type TableDataType = {
  title: string;
  type: keyof V4MrrBreakdownResponse;
  activityType: string;
  count: number;
  value: number;
};

/** Maps breakdown keys to ChartMogul activity type filter values */
const ACTIVITY_TYPE_MAP: Record<string, string> = {
  newbusiness: 'new_biz',
  expansion: 'expansion',
  contraction: 'contraction',
  churn: 'churn',
  reactivation: 'reactivation',
};

const MrrBreakdown: FC<MrrBreakdownProps> = ({ className }) => {
  const [range, setRange] = useState([moment().startOf('month'), moment().endOf('month')]);
  const [exporting, setExporting] = useState(false);

  // Drill-down modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalType, setModalType] = useState('');
  const [activities, setActivities] = useState<V4MrrBreakdownActivity[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesCursor, setActivitiesCursor] = useState<string | null>(null);
  const [activitiesHasMore, setActivitiesHasMore] = useState(false);
  const [activitiesPage, setActivitiesPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const PER_PAGE = 20;

  const handleExportAll = async () => {
    setExporting(true);
    try {
      const fileUrl = await exportAllMrrBreakdown();
      window.open(fileUrl, '_blank');
    } catch (error) {
      // silently fail
    } finally {
      setExporting(false);
    }
  };

  const { mrrBreakdown, loading: mrrBreakdownLoading } = useMrrBreakdown(
    range[0].format('YYYY-MM-DD'),
    range[1].format('YYYY-MM-DD'),
  );

  const fetchActivities = useCallback(
    async (type: string, cursor?: string) => {
      setActivitiesLoading(true);
      try {
        const result = await getMrrBreakdownActivities(
          range[0].format('YYYY-MM-DD'),
          range[1].format('YYYY-MM-DD'),
          type,
          cursor,
          PER_PAGE,
        );
        setActivities(result.entries);
        setActivitiesCursor(result.cursor);
        setActivitiesHasMore(result.hasMore);
      } catch {
        setActivities([]);
      } finally {
        setActivitiesLoading(false);
      }
    },
    [range],
  );

  const handleRowClick = useCallback(
    (record: TableDataType) => {
      const activityType = ACTIVITY_TYPE_MAP[record.activityType] ?? record.activityType;
      setModalTitle(record.title);
      setModalType(activityType);
      setTotalCount(record.count);
      setActivitiesPage(1);
      setModalVisible(true);
      fetchActivities(activityType);
    },
    [fetchActivities],
  );

  const handleNextPage = useCallback(() => {
    if (activitiesCursor && activitiesHasMore) {
      const nextPage = activitiesPage + 1;
      setActivitiesPage(nextPage);
      fetchActivities(modalType, activitiesCursor);
    }
  }, [activitiesCursor, activitiesHasMore, activitiesPage, fetchActivities, modalType]);

  const handlePrevPage = useCallback(() => {
    if (activitiesPage > 1) {
      // Re-fetch from start and skip pages (simplified: go back to page 1)
      setActivitiesPage(1);
      fetchActivities(modalType);
    }
  }, [activitiesPage, fetchActivities, modalType]);

  const dataSource: TableDataType[] = useMemo(() => {
    if (mrrBreakdownLoading) {
      return [];
    }

    return [
      {
        title: 'New Business MRR',
        type: 'newbusiness' as keyof V4MrrBreakdownResponse,
        activityType: 'newbusiness',
        count: mrrBreakdown.newbusiness.count,
        value: mrrBreakdown.newbusiness.total / 100,
      },
      {
        title: 'Expansion MRR',
        type: 'expansion' as keyof V4MrrBreakdownResponse,
        activityType: 'expansion',
        count: mrrBreakdown.expansion.count,
        value: mrrBreakdown.expansion.total / 100,
      },
      {
        title: 'Contraction MRR',
        type: 'contraction' as keyof V4MrrBreakdownResponse,
        activityType: 'contraction',
        count: mrrBreakdown.contraction.count,
        value: mrrBreakdown.contraction.total / 100,
      },
      {
        title: 'Churn MRR',
        type: 'churn' as keyof V4MrrBreakdownResponse,
        activityType: 'churn',
        count: mrrBreakdown.churn.count,
        value: mrrBreakdown.churn.total / 100,
      },
      {
        title: 'Reactivation MRR',
        type: 'reactivation' as keyof V4MrrBreakdownResponse,
        activityType: 'reactivation',
        count: mrrBreakdown.reactivation.count,
        value: mrrBreakdown.reactivation.total / 100,
      },
    ];
  }, [mrrBreakdown, mrrBreakdownLoading]);

  const columns: ColumnsType<TableDataType> = [
    {
      title: '',
      dataIndex: 'count',
      key: 'count',
      width: 60,
      render: (count: number) => <span style={{ color: count > 0 ? colors.blue : '#ccc' }}>{count}</span>,
    },
    {
      title: '',
      dataIndex: 'title',
      key: 'title',
    },
    {
      title: '',
      dataIndex: 'value',
      key: 'value',
      align: 'right',
      render: (text: number) => formatPrice(text, undefined, 0),
    },
  ];

  const modalColumns: ColumnsType<V4MrrBreakdownActivity> = [
    {
      title: 'Customer',
      dataIndex: 'customerName',
      key: 'customerName',
      width: 200,
      ellipsis: true,
      render: (_: string, record: V4MrrBreakdownActivity) => {
        if (record.accountId && record.departmentId) {
          return (
            <a
              href={`https://v3-app.shyfter.co/app/super-admin/accounts/${record.accountId}/${record.departmentId}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {record.customerName}
            </a>
          );
        }
        return record.customerName;
      },
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      width: 100,
      render: (desc: string) => {
        if (desc.toLowerCase().includes('yearly')) return 'Year';
        if (desc.toLowerCase().includes('monthly')) return 'Month';
        return desc;
      },
    },
    {
      title: 'MRR Movement',
      dataIndex: 'mrrMovement',
      key: 'mrrMovement',
      width: 140,
      render: (v: number) => `€${(v / 100).toFixed(2)} MRR`,
    },
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      width: 130,
      defaultSortOrder: 'descend',
      render: (d: string) => moment(d).format('MMM D, YYYY'),
    },
  ];

  const totalPages = Math.max(1, Math.ceil(totalCount / PER_PAGE));

  const rangeOptions = [
    {
      label: 'Last Month',
      value: 'last_month',
      optionRange: [moment().subtract(1, 'month').startOf('month'), moment().subtract(1, 'month').endOf('month')],
    },
    {
      label: 'This Week',
      value: 'week',
      optionRange: [moment().startOf('week'), moment().endOf('week')],
    },
    {
      label: 'This Month',
      value: 'month',
      optionRange: [moment().startOf('month'), moment().endOf('month')],
    },
    {
      label: 'This Quarter',
      value: 'quarter',
      optionRange: [moment().startOf('quarter'), moment().endOf('quarter')],
    },
    {
      label: 'This Year',
      value: 'year',
      optionRange: [moment().startOf('year'), moment().endOf('year')],
    },
  ];

  return (
    <div key={'mrr-breakdown'} className={`${className} chart-wrapper`}>
      <div className={'header-wrapper'}>
        <span className={'title'}>MRR Breakdown</span>
        <span className={'amount'}>
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            onClick={handleExportAll}
            loading={exporting}
            className="export-all-button"
          >
            Export All
          </Button>
          <Select
            defaultValue={'month'}
            options={rangeOptions}
            dropdownMatchSelectWidth={false}
            onChange={(_, option) => setRange((option as { optionRange: typeof range }).optionRange)}
          />
        </span>
      </div>
      <Spin spinning={mrrBreakdownLoading}>
        <Table
          className={'table'}
          columns={columns}
          dataSource={dataSource}
          showHeader={false}
          pagination={false}
          rowKey="activityType"
          onRow={(record) => ({
            onClick: () => record.count > 0 && handleRowClick(record),
            style: { cursor: record.count > 0 ? 'pointer' : 'default' },
          })}
          summary={() => (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} />
              <Table.Summary.Cell index={1}>
                <strong>Net MRR Movement</strong>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={2} align={'right'}>
                <strong>{formatPrice((mrrBreakdown?.totalMRRMovement ?? 0) / 100, undefined, 0)}</strong>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          )}
        />
      </Spin>

      <Modal
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={900}
        title={null}
        bodyStyle={{ padding: '20px 24px' }}
      >
        <div style={{ fontSize: 15, marginBottom: 8 }}>
          <strong>
            {totalCount} customers generated {totalCount} {modalTitle?.toLowerCase().replace(' mrr', '')} activities
          </strong>
          <span style={{ color: '#999', marginLeft: 8 }}>
            {range[0].format('MMM D, YYYY')} to {range[1].format('MMM D, YYYY')}
          </span>
        </div>
        <Table
          columns={modalColumns}
          dataSource={activities}
          loading={activitiesLoading}
          pagination={false}
          rowKey={(_, i) => String(i)}
          size="small"
          style={{ marginTop: 16 }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            marginTop: 16,
            fontSize: 13,
          }}
        >
          <Button disabled={activitiesPage <= 1} onClick={handlePrevPage} size="small">
            Prev
          </Button>
          <span>
            Page {activitiesPage} of {totalPages}
          </span>
          <Button disabled={!activitiesHasMore} onClick={handleNextPage} size="small">
            Next
          </Button>
        </div>
      </Modal>
    </div>
  );
};

const MrrBreakdownStyled = styled(MrrBreakdown)`
  .header-wrapper {
    .amount {
      display: flex;
      align-items: center;
      gap: 8px;

      .export-all-button {
        background-color: ${colors.green};
        border-color: ${colors.green};

        &:hover {
          background-color: #008c45;
          border-color: #008c45;
        }
      }
    }
  }

  .table {
    max-height: 100%;

    td {
      padding: 12px 16px;
    }

    .ant-table-tbody > tr {
      & > td {
        border: none;
      }

      &:hover > td {
        background: #fafafa;
      }
    }

    .ant-table-summary > tr > td {
      border-top: 1px solid #f0f0f0;
    }
  }
`;

export default MrrBreakdownStyled;
