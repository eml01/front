import React, { FC, useState, useEffect, useMemo } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Table } from 'antd';

type TableViewProps = {
  tableData: any;
  loading: boolean;
  selectedIdsCount: number;
  selectedField?: string;
  className?: string;
};

const TableView: FC<TableViewProps> = ({ tableData, loading, selectedIdsCount, selectedField, className }) => {
  const [expandedRowKeys, setExpandedRowKeys] = useState<React.Key[]>([]);

  useEffect(() => {
    setExpandedRowKeys([]);
  }, [loading]);

  const columns = useMemo(
    () =>
      tableData.columns?.map((col: any) =>
        col.dataIndex && col.dataIndex === selectedField
          ? {
              ...col,
              onCell: () => ({ className: 'selected-column' }),
              onHeaderCell: () => ({ className: 'selected-column' }),
            }
          : col,
      ) ?? [],
    [tableData.columns, selectedField],
  );

  return (
    <Table
      rowKey={'id'}
      dataSource={tableData.data}
      columns={columns}
      pagination={false}
      className={className}
      loading={loading}
      scroll={{ x: 'max-content' }}
      expandable={{
        showExpandColumn: selectedIdsCount > 1,
        expandedRowKeys,
        onExpandedRowsChange: (keys) => setExpandedRowKeys([...keys]),
        expandIcon: ({ expanded, record, expandable, onExpand }) => (
          <Icon
            icon={['fas', 'chevron-right']}
            rotation={expanded ? 90 : undefined}
            onClick={(e) => onExpand(record, e as any)}
            className={`expand-icon ${expandable ? 'expandable' : ''}`}
            size={'xs'}
          />
        ),
      }}
    />
  );
};

export const TableViewStyled = styled(TableView)`
  .ant-table {
    padding: 12px;
    border-radius: 12px;
    border: 1px solid #E5E7EB;
    background: white;
  }

  .expand-icon {
    margin-right: 10px;
    visibility: hidden;

    &.expandable {
      visibility: inherit;
    }
  }

  .ant-table-thead {
    .ant-table-cell {
      border: none !important;
      background: #F9FAFB;
      padding: 10px 16px;
      font-size: 13px;
      font-weight: 600;
      color: #6B7280;
      text-transform: uppercase;
      letter-spacing: 0.3px;

      &:first-of-type {
        border-top-left-radius: 8px;
        border-bottom-left-radius: 8px;
      }

      &:last-of-type {
        border-top-right-radius: 8px;
        border-bottom-right-radius: 8px;
      }

      &::before {
        display: none;
      }

      &.selected-column {
        background: rgba(0, 166, 81, 0.15) !important;
        color: ${colors.green};
      }

      .ant-table-column-sorter {
        color: #D1D5DB;

        .ant-table-column-sorter-up.active,
        .ant-table-column-sorter-down.active {
          color: ${colors.green};
        }
      }
    }
  }

  .ant-table-tbody {
    .ant-table-cell {
      padding: 12px 16px;
      font-size: 13px;

      &:first-of-type {
        border-top-left-radius: 8px;
        border-bottom-left-radius: 8px;
      }

      &:last-of-type {
        border-top-right-radius: 8px;
        border-bottom-right-radius: 8px;
      }

      &.selected-column {
        background: rgba(0, 166, 81, 0.06) !important;
        font-weight: 600;
      }
    }

    .ant-table-row {
      transition: background-color 0.15s ease;

      &:hover > td {
        background: #F0FDF4 !important;
      }

      &:last-of-type .ant-table-cell {
        border: none;
      }
    }
  }
}
`;
