import { useAppState } from '@/hooks/use-app-state';
import { Drawer, Empty, Spin, Table, Tag, Tooltip } from 'antd';
import moment from 'moment';
import React, { FC } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { TalanFileType, TalanImport, TalanImportStatus } from '../api';
import { useTalanImports } from '../hooks';

type TalanHistoryDrawerProps = {
  visible: boolean;
  onClose: () => void;
};

const STATUS_COLORS: Record<TalanImportStatus, string | undefined> = {
  completed: 'green',
  pending: 'gold',
  cancelled: undefined,
  failed: 'red',
};

const FILE_TYPE_COLORS: Record<TalanFileType, string> = {
  budget_forecast: 'blue',
  real_turnover: 'purple',
};

/** Wide enough that the status column is never cut off, but not past the viewport. */
const DRAWER_WIDTH = 880;

/**
 * Compact table styles: everything that can wrap (dates, period, headers) is
 * pinned to one line at a smaller font size and the filename is ellipsized with
 * a tooltip carrying the full name.
 */
const TableWrapper = styled.div`
  .ant-table {
    font-size: 12px;
  }

  .ant-table-thead > tr > th {
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
    padding: 8px;
  }

  .ant-table-tbody > tr > td {
    padding: 8px;
  }

  .cell-main {
    white-space: nowrap;
  }

  .cell-sub {
    font-size: 11px;
    color: #999;
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cell-file {
    display: block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cell-error {
    color: #ff4d4f;
  }

  .ant-tag {
    margin-right: 0;
    font-size: 11px;
    line-height: 18px;
  }
`;

/**
 * Every Talan upload of the department: which report, by whom, on which period,
 * which column was imported, and how many days were created or replaced. Failed
 * uploads are listed too, with the reason, so a rejected file leaves a trace
 * instead of only a toast.
 */
const TalanHistoryDrawer: FC<TalanHistoryDrawerProps> = ({ visible, onClose }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { activeDepartmentId } = useAppState();
  const { imports, loading } = useTalanImports(activeDepartmentId, visible);

  const statusLabel = (status: TalanImportStatus) =>
    t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.STATUS.${status.toUpperCase()}`);

  const errorLabel = (record: TalanImport) =>
    record.errorCode
      ? t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.ERRORS.${record.errorCode.toUpperCase()}`, {
          defaultValue: record.errorMessage ?? '',
        })
      : null;

  const columns = [
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COL_DATE'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 132,
      // eslint-disable-next-line react/display-name
      render: (value: string | null, record: TalanImport) => (
        <div>
          <div className="cell-main">{value ? moment(value).format('DD/MM/YYYY HH:mm') : '-'}</div>
          {record.uploadedBy?.name && (
            <Tooltip title={record.uploadedBy.name}>
              <div className="cell-sub">
                {t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.UPLOADED_BY', { name: record.uploadedBy.name })}
              </div>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COL_TYPE'),
      dataIndex: 'fileType',
      key: 'fileType',
      width: 108,
      // eslint-disable-next-line react/display-name
      render: (fileType: TalanFileType) => (
        <Tag color={FILE_TYPE_COLORS[fileType]}>
          {t(`SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.TYPE.${String(fileType).toUpperCase()}`, {
            defaultValue: fileType,
          })}
        </Tag>
      ),
    },
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COL_FILE'),
      dataIndex: 'originalFilename',
      key: 'originalFilename',
      // eslint-disable-next-line react/display-name
      render: (value: string, record: TalanImport) => (
        <div>
          <Tooltip title={value}>
            <span className="cell-file">{value}</span>
          </Tooltip>
          {record.storeName && (
            <Tooltip title={record.storeName}>
              <div className="cell-sub">{record.storeName}</div>
            </Tooltip>
          )}
          {errorLabel(record) && (
            <Tooltip title={errorLabel(record)}>
              <div className="cell-sub cell-error">{errorLabel(record)}</div>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COL_PERIOD'),
      dataIndex: 'periodStart',
      key: 'period',
      width: 128,
      // eslint-disable-next-line react/display-name
      render: (_: string, record: TalanImport) => (
        <div>
          <div className="cell-main">
            {record.periodStart && record.periodEnd
              ? `${moment(record.periodStart).format('DD/MM')} - ${moment(record.periodEnd).format('DD/MM/YYYY')}`
              : '-'}
          </div>
          {record.sectionName && (
            <Tooltip title={record.sectionName}>
              <div className="cell-sub">{record.sectionName}</div>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COL_COLUMN'),
      dataIndex: 'valueColumn',
      key: 'valueColumn',
      width: 118,
      // eslint-disable-next-line react/display-name
      render: (value: string | null) =>
        value ? (
          <Tooltip title={value}>
            <span className="cell-file">{value}</span>
          </Tooltip>
        ) : (
          '-'
        ),
    },
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COL_ROWS'),
      dataIndex: 'rowsCreated',
      key: 'rows',
      width: 110,
      align: 'center' as const,
      render: (_: number, record: TalanImport) =>
        record.status === 'completed' ? `${record.rowsCreated} / ${record.rowsReplaced}` : '-',
    },
    {
      title: t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.COL_STATUS'),
      dataIndex: 'status',
      key: 'status',
      width: 100,
      align: 'center' as const,
      // eslint-disable-next-line react/display-name
      render: (status: TalanImportStatus, record: TalanImport) => {
        const tag = <Tag color={STATUS_COLORS[status]}>{statusLabel(status)}</Tag>;
        const error = errorLabel(record);

        return error ? <Tooltip title={error}>{tag}</Tooltip> : tag;
      },
    },
  ];

  return (
    <Drawer
      title={t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.HISTORY_TITLE')}
      placement="right"
      width={DRAWER_WIDTH}
      onClose={onClose}
      visible={visible}
      destroyOnClose
    >
      <Spin spinning={loading}>
        {imports.length === 0 && !loading ? (
          <Empty description={t('SETTINGS.INSIGHTS.DAILY_TURNOVER.TALAN.HISTORY_EMPTY')} />
        ) : (
          <TableWrapper>
            <Table
              rowKey="id"
              size="small"
              columns={columns}
              dataSource={imports}
              scroll={{ x: 'max-content' }}
              pagination={{ pageSize: 15, hideOnSinglePage: true }}
            />
          </TableWrapper>
        )}
      </Spin>
    </Drawer>
  );
};

export default TalanHistoryDrawer;
