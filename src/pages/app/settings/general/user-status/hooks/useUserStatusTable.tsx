import { useAppState } from '@/hooks/use-app-state';
import Color from '@/pages/app/components/Color';
import { AlignType } from '@/types/alignType.model';
import { IUserStatus } from '@/types/user-status.model';
import { MenuOutlined } from '@ant-design/icons';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SortableHandle } from 'react-sortable-hoc';
import TableRowActions from '../components/TableRowActions';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', color: '#999' }} />);

export const useUserStatusTable = (
  onChangeActiveStatus: (status: IUserStatus) => void,
  onChangeShowAssignDrawer: (status: IUserStatus) => void,
  onWantToDelete: (statusId: string) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { i18n, t } = useTranslation();
  const { activeDepartment } = useAppState();

  useEffect(() => {
    setColumns([
      {
        title: '',
        dataIndex: 'sort',
        width: 30,
        className: 'drag-visible',
        render: () => <DragHandle />,
      },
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
        render: (text: any, record: any) => {
          return <Color style={{ background: record.background }} />;
        },
      },
      ...(activeDepartment?.access?.prices
        ? [
            {
              title: t('GLOBAL.GROSS_COST'),
              dataIndex: 'hourlyRateBruto',
              sorter: (a: any, b: any) => a.hourlyRateBruto - b.hourlyRateBruto,
              render: (hourlyRateBruto: number) => {
                return (
                  <span>
                    {new Intl.NumberFormat(i18n.language, {
                      style: 'currency',
                      currency: activeDepartment?.currency || 'EUR',
                    }).format(hourlyRateBruto)}{' '}
                    / h
                  </span>
                );
              },
            },
            {
              title: t('GLOBAL.EMPLOYER_COST_COEFFICIENT'),
              dataIndex: 'employerCostCoefficient',
              sorter: (a: any, b: any) => a.employerCostCoefficient - b.employerCostCoefficient,
            },
          ]
        : []),
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: IUserStatus) => (
          <TableRowActions
            onEdit={() => onChangeActiveStatus(record)}
            onDelete={() => onWantToDelete(record.id!)}
            onAssign={() => onChangeShowAssignDrawer(record)}
          />
        ),
      },
    ]);
  }, [activeDepartment]);

  return { columns };
};
