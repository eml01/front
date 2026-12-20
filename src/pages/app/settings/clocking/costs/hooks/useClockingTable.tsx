import React, { useEffect, useState } from 'react';
import Color from '@/pages/app/components/Color';
import TableRowActions from '../components/TableRowActions';
import { Checkbox } from 'antd';
import { ICost } from '@/types/cost.model';
import { useTranslation } from 'react-i18next';
import { MenuOutlined } from '@ant-design/icons';
import { SortableHandle } from 'react-sortable-hoc';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', color: '#999' }} />);

export const useClockingTable = (
  setActiveCost: React.Dispatch<React.SetStateAction<ICost | null>>,
  setDrawerVisible: React.Dispatch<React.SetStateAction<boolean>>,
  setCostToDelete: React.Dispatch<React.SetStateAction<ICost | null>>,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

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
        width: 100,
        sorter: (a: any, b: any) => a.id.localeCompare(b.id),
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
      },
      {
        title: t('SETTINGS.TOOLBOX.COSTS.COLUMNS.FORMAT'),
        dataIndex: 'format',
      },
      {
        title: t('GLOBAL.MANDATORY'),
        dataIndex: 'mandatory',
        render: (text: string, record: ICost) => {
          return <Checkbox checked={record.mandatory} disabled />;
        },
      },
      {
        title: t('GLOBAL.COLOR'),
        dataIndex: 'color',
        width: 100,
        render: (text: string, record: ICost) => {
          return <Color style={{ background: record.color }} />;
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right',
        width: 250,
        render: (text: string, record: ICost) => (
          <TableRowActions
            cost={record}
            setActiveCost={setActiveCost}
            setDrawerVisible={setDrawerVisible}
            setCostToDelete={setCostToDelete}
          />
        ),
      },
    ]);
  }, []);
  
  return { columns };
};
