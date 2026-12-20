import { useAppState } from '@/hooks/use-app-state';
import { AlignType } from '@/types/alignType.model';
import { IDayoff } from '@/types/dayoff.model';
import Checkbox from 'antd/lib/checkbox/Checkbox';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TableRowActions from '../components/TableRowActions';

export const useAbsencesTable = (
  setActiveDayOff: (dayOff: IDayoff) => void,
  onWantToDelete: (dayOffId: string) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { dayoffTypes } = useAppState();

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
        dataIndex: 'shortCode',
      },
      {
        title: t('GLOBAL.TYPE'),
        dataIndex: 'dayoffType',
        sorter: (a: any, b: any) => a.dayoffType?.localeCompare(b.dayoffType),
        render: (text: string, record: IDayoff) => {
          if (!record.dayoffType) {
            return;
          }
          const dayoffType = dayoffTypes.find((dayoffType) => dayoffType.id == record.dayoffType);
          return dayoffType ? t(`HR.COUNTER_TYPES.${dayoffType.id}`) : null;
        },
      },
      {
        title: t('GLOBAL.APP'),
        dataIndex: 'displayUser',
        render: (text: string, record: IDayoff) => <Checkbox disabled={false} checked={record.displayUser} />,
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: IDayoff) => (
          <TableRowActions onEdit={() => setActiveDayOff(record)} onDelete={() => onWantToDelete(record.id!)} />
        ),
      },
    ]);
  }, [dayoffTypes]);

  return { columns };
};
