import React, { useEffect, useState } from 'react';
import TableRowActions from '../components/TableRowActions';
import { AxiosResponse } from 'axios';
import { Moment } from 'moment/moment';
import { IUser } from '@/types/user.model';
import { useTranslation } from 'react-i18next';

export const useAttendanceSheetTable = (
  rangePickerValues: [Moment, Moment],
  onDownload: (recordId: string) => Promise<AxiosResponse<any>>,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    const [start, end] = rangePickerValues;
    const startFormatted = start.format('L');
    const endFormatted = end.format('L');

    setColumns([
      {
        dataIndex: 'recordId',
        title: t('GLOBAL.ID'),
      },
      {
        dataIndex: 'displayName',
        title: t('GLOBAL.NAME'),
        sorter: (a: IUser, b: IUser) => (a?.displayName || '').localeCompare(b?.displayName || ''),
      },
      {
        dataIndex: 'status',
        title: t('GLOBAL.USER_CATEGORY_SHORT'),
        sorter: (a: IUser, b: IUser) => (a?.category?.name || '').localeCompare(b?.category?.name || ''),
        render: (text: string, user: IUser) => {
          return user?.category?.name;
        },
      },
      {
        dataIndex: 'start',
        title: t('GLOBAL.ENTRY_DATE'),
        render: () => startFormatted,
      },
      {
        dataIndex: 'end',
        title: t('GLOBAL.RELEASE_DATE'),
        render: () => endFormatted,
      },
      {
        dataIndex: 'actions',
        title: t('GLOBAL.ACTIONS'),
        render: (text: string, user: IUser) => {
          return <TableRowActions recordId={user.recordId!} onDownload={onDownload} />;
        },
      },
    ]);
  }, [rangePickerValues]);
  
  return { columns };
};
