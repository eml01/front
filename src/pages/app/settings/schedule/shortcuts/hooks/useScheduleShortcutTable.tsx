import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import Color from '@/pages/app/components/Color';
import TableRowActions from '../components/TableRowActions';
import { useTranslation } from 'react-i18next';
import { IShortcut } from '@/types/shortcut.model';
import { AlignType } from '@/types/alignType.model';

export const useScheduleShortcutTable = (
  onChangeActiveShortcut: (shortcut: IShortcut) => void,
  onWantToDelete: (shortcutId: string) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.ID'),
        dataIndex: 'id',
        sorter: (a: any, b: any) => a.id.localeCompare(b.id),
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        sorter: (a: any, b: any) => a.name?.localeCompare(b.name),
      },
      {
        title: t('GLOBAL.CODE'),
        dataIndex: 'shortcut',
      },
      {
        title: t('GLOBAL.START'),
        displayName: 'start',
        sorter: (a: any, b: any) => a.start! - b.start!,
        render: (text: string, record: IShortcut) => moment.unix(record.start!).format('HH:mm'),
      },
      {
        title: t('GLOBAL.END'),
        displayName: 'end',
        sorter: (a: any, b: any) => a.end! - b.end!,
        render: (text: string, record: IShortcut) => moment.unix(record.end!).format('HH:mm'),
      },
      {
        title: t('GLOBAL.PAID_BREAK'),
        displayName: 'break_paid',
        sorter: (a: any, b: any) => (a.break_paid ?? 0) - (b.break_paid ?? 0),
        render: (text: string, record: IShortcut) =>
          record.break_paid ? moment.utc(record.break_paid * 1000).format('HH:mm') : '-',
      },
      {
        title: t('GLOBAL.UNPAID_BREAK'),
        displayName: 'break_unpaid',
        sorter: (a: any, b: any) => (a.break_unpaid ?? 0) - (b.break_unpaid ?? 0),
        render: (text: string, record: IShortcut) =>
          record.break_unpaid ? moment.utc(record.break_unpaid * 1000).format('HH:mm') : '-',
      },
      {
        title: t('GLOBAL.COLOR'),
        dataIndex: 'color',
        render: (text: string, record: IShortcut) => {
          return <Color style={{ background: record.color }} />;
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: IShortcut) => (
          <TableRowActions onEdit={() => onChangeActiveShortcut(record)} onDelete={() => onWantToDelete(record.id!)} />
        ),
      },
    ]);
  }, []);

  return { columns };
};
