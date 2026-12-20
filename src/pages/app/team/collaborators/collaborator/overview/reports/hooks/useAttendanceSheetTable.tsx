import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import TableRowActions from '@/pages/app/reports/attendance-sheets/components/TableRowActions';
import { AxiosResponse } from 'axios';
import { IUser } from '@/types/user.model';
import { useTranslation } from 'react-i18next';
import { IDataSourceItem } from '../AttendanceSheets';

export const useAttendanceSheetTable = (
  user: IUser | undefined,
  onDownload: ({ start, end }: IDataSourceItem) => Promise<AxiosResponse<any>>,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.MONTH'),
        dataIndex: 'month',
        render: (text: string, item: IDataSourceItem) => {
          return <span style={{ textTransform: 'capitalize' }}>{moment.unix(item.start).format('MMMM YYYY')}</span>;
        },
      },
      {
        title: t('GLOBAL.ENTRY_DATE'),
        dataIndex: 'start',
        sorter: (a: IDataSourceItem, b: IDataSourceItem) => a.start - b.start,
        render: (text: string, item: IDataSourceItem) => {
          return moment.unix(item.start).format('L');
        },
      },
      {
        title: t('GLOBAL.RELEASE_DATE'),
        dataIndex: 'end',
        sorter: (a: IDataSourceItem, b: IDataSourceItem) => a.end - b.end,
        render: (text: string, item: IDataSourceItem) => {
          return moment.unix(item.end).format('L');
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'actions',
        render: (text: string, item: IDataSourceItem) => {
          const { start, end } = item;
          return <TableRowActions recordId={user!.recordId!} onDownload={() => onDownload({ start, end })} />;
        },
      },
    ]);
  }, [user]);
  
  return { columns };
};
