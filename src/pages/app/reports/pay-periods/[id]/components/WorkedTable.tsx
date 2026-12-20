import { IPaySheet, IPaySheetRow } from '@/types/pay-periods/pay-sheet.model';
import { Table } from 'antd';
import React from 'react';
import styled from 'styled-components';
import { useWorkedTable } from '../hooks';

interface Props {
  className?: string;
  paySheet: IPaySheet | null;
  rows: IPaySheetRow[];
  rowsCopy: IPaySheetRow[];
  loading: boolean;
  format: 'h,m' | 'hhmm';
  onSearch: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const WorkedTable: React.FC<Props> = ({ className, paySheet, rows, loading, format, onSearch }) => {
  const { columns } = useWorkedTable(format, paySheet, onSearch);

  return <Table className={className} columns={columns} dataSource={rows} pagination={false} loading={loading} />;
};

export default styled(WorkedTable)`
  .ant-table-tbody {
    .ant-table-cell {
      &.user {
        background-color: #f7f7f7;
      }

      &.supp {
        background-color: #f0f9ff;
      }

      &.comp {
        background-color: #ffedf1;
      }
    }
  }
`;
