import { IPaySheetAbsence, IPaySheetAbsenceRow } from '@/types/pay-periods/pay-sheet.model';
import { Table } from 'antd';
import React from 'react';
import styled from 'styled-components';
import { useAbsenceTable } from '../hooks';

interface Props {
  className?: string;
  absenceSheet: IPaySheetAbsence | null;
  rows: IPaySheetAbsenceRow[];
  rowsCopy: IPaySheetAbsenceRow[];
  loading: boolean;
  format: 'h,m' | 'hhmm';
  onSearch: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const WorkedTable: React.FC<Props> = ({ className, rows, loading, format, onSearch }) => {
  const { columns } = useAbsenceTable(format, onSearch);

  return <Table className={className} columns={columns} dataSource={rows} pagination={false} loading={loading} />;
};

export default styled(WorkedTable)`
  .ant-table-thead {
    .ant-table-cell {
      font-size: 11px !important;
    }

    .payed {
      background-color: #f0f9ff;
      font-size: 16px !important;
      font-weight: bold;
    }

    .not-payed {
      background-color: #ffedf1;
      font-size: 16px !important;
      font-weight: bold;
    }

    .returned {
      background-color: #eee;
      font-size: 16px !important;
      font-weight: bold;
    }
  }

  .group {
    border-right: 1px solid #ccc;
  }

  .user {
    border-right: 1px solid #ccc;
  }

  .ant-table-tbody {
    .ant-table-cell {
      &.user {
        background-color: #f7f7f7;
      }
    }
  }
`;
