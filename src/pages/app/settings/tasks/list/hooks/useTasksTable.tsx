import React, { useEffect, useState } from 'react';
import Color from '@/pages/app/components/Color';
import TableRowActions from '../components/TableRowActions';
import { ITask } from '@/types/task.model';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';

export const useTasksTable = (onChangeActiveTask: (task: ITask) => void, onWantToDelete: (taskId: string) => void) => {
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
        title: t('GLOBAL.COLOR'),
        dataIndex: 'background',
        render: (text: string, record: ITask) => {
          return <Color style={{ background: record.background }} />;
        },
      },
      {
        title: t('GLOBAL.CODE'),
        dataIndex: 'shortCode',
        sorter: (a: any, b: any) => a.shortCode?.localeCompare(b.shortCode),
      },
      {
        title: t('GLOBAL.DEFAULT_DURATION'),
        dataIndex: 'minutes',
        sorter: (a: any, b: any) => b.minutes || 0 - a.minutes || 0,
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: ITask) => (
          <TableRowActions onEdit={() => onChangeActiveTask(record)} onDelete={() => onWantToDelete(record.id!)} />
        ),
      },
    ]);
  }, []);

  return { columns };
};
