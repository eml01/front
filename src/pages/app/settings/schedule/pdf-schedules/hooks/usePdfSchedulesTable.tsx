import React, { useEffect, useState } from 'react';
import TableRowActions from '../components/TableRowActions';
import { Checkbox } from 'antd';
import { useTranslation } from 'react-i18next';
import { WeeklySchedulesResponse } from '../types';
import { AlignType } from '@/types/alignType.model';

export const usePdfSchedulesTable = (
  onChangeActiveWeeklySchedule: (schedule: WeeklySchedulesResponse) => void,
  onWantToDelete: (scheduleId: string) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        sorter: (a: any, b: any) => a.name?.localeCompare(b.name),
      },
      {
        title: t('GLOBAL.RECIPIENTS'),
        dataIndex: 'recipients',
        render: (text: string, record: WeeklySchedulesResponse) => record.recipients.join(', '),
      },
      {
        title: t('GLOBAL.FREE_SHIFTS'),
        dataIndex: 'freeshifts',
        render: (text: string, record: WeeklySchedulesResponse) => <Checkbox disabled checked={record.freeshifts} />,
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: WeeklySchedulesResponse) => (
          <TableRowActions
            onEdit={() => onChangeActiveWeeklySchedule(record)}
            onDelete={() => onWantToDelete(record.id!)}
          />
        ),
      },
    ]);
  }, []);
  
  return { columns };
};
