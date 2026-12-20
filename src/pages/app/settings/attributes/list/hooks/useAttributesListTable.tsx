import React, { useEffect, useState } from 'react';
import TableRowActions from '../components/TableRowActions';
import { Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { MenuOutlined } from '@ant-design/icons';
import { IResource } from '@/types/resource.model';
import { AlignType } from '@/types/alignType.model';
import { SortableHandle } from 'react-sortable-hoc';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', color: '#999' }} />);

export const useAttributesListTable = (
  onWantToDelete: (resourceId: string) => void,
  onChangeActiveResource: (resource: IResource) => void,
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
        sorter: (a: any, b: any) => a.id.localeCompare(b.id),
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        sorter: (a: any, b: any) => a.name?.localeCompare(b.name),
      },
      {
        title: t('GLOBAL.ITEMS'),
        dataIndex: 'items',
        render: (text: string, record: IResource) => <Space>{(record?.attributes || []).length}</Space>,
        sorter: (a: any, b: any) => (b.attributes || []).length - (a.attributes || []).length,
      },
      {
        title: t('GLOBAL.FIELDS'),
        dataIndex: 'fields',
        render: (text: string, record: IResource) => <Space>{(record?.fields || []).length}</Space>,
        sorter: (a: any, b: any) => (b.fields || []).length - (a.fields || []).length,
      },
      {
        title: t('GLOBAL.VISIBLE'),
        dataIndex: 'displayWhenFreeClocking',
        render: (text: string, record: any) => {
          return <span>{record?.displayWhenFreeClocking ? t('GLOBAL.YES') : t('GLOBAL.NO')}</span>;
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: IResource) => (
          <TableRowActions onEdit={() => onChangeActiveResource(record)} onDelete={() => onWantToDelete(record.id!)} />
        ),
      },
    ]);
  }, []);

  return { columns };
};
