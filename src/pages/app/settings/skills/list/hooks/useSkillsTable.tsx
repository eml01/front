import React, { useEffect, useState } from 'react';
import Color from '@/pages/app/components/Color';
import TableRowActions from '../components/TableRowActions';
import { ISkill } from '@/types/skill.model';
import { useTranslation } from 'react-i18next';
import { MenuOutlined } from '@ant-design/icons';
import { AlignType } from '@/types/alignType.model';
import { useAppState } from '@/hooks/use-app-state';
import { SortableHandle } from 'react-sortable-hoc';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', color: '#999' }} />);

export const useSkillsTable = (
  onChangeActiveSkill: (skill: ISkill) => void,
  onChangeShowAssign: (skill: ISkill) => void,
  onWantToDelete: (skillId: string) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t, i18n } = useTranslation();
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
        title: t('GLOBAL.EMPLOYEE_COST'),
        dataIndex: 'price',
        sorter: (a: any, b: any) => a.price - b.price,
        render: (price: number) => {
          return (
            <span>
              {new Intl.NumberFormat(i18n.language, {
                style: 'currency',
                currency: activeDepartment?.currency || 'EUR',
              }).format(price)}{' '}
              / h
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.EMPLOYER_COST'),
        dataIndex: 'priceBruto',
        sorter: (a: any, b: any) => a.priceBruto - b.priceBruto,
        render: (priceBruto: number) => {
          return (
            <span>
              {new Intl.NumberFormat(i18n.language, {
                style: 'currency',
                currency: activeDepartment?.currency || 'EUR',
              }).format(priceBruto)}{' '}
              / h
            </span>
          );
        },
      },
      {
        title: t('GLOBAL.COLOR'),
        dataIndex: 'background',
        render: (text: string, record: ISkill) => {
          return <Color style={{ background: record.background }} />;
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: ISkill) => (
          <TableRowActions
            onEdit={() => onChangeActiveSkill(record)}
            onDelete={() => onWantToDelete(record.id!)}
            onAssign={() => onChangeShowAssign(record)}
          />
        ),
      },
    ]);
  }, [activeDepartment]);

  return { columns };
};
