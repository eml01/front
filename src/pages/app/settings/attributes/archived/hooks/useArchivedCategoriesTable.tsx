import React, { useEffect, useState } from 'react';
import TableRowActions from '../components/TableRowActions';
import { Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';
import { ArchivedResource } from '../types';

export const useArchivedCategoriesTable = (onRestore: (resource: ArchivedResource) => void) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.ID'),
        dataIndex: 'id',
        sorter: (a: ArchivedResource, b: ArchivedResource) => a.id.localeCompare(b.id),
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        sorter: (a: ArchivedResource, b: ArchivedResource) => (a.name || '').localeCompare(b.name || ''),
      },
      {
        title: t('GLOBAL.ITEMS'),
        dataIndex: 'attributesCount',
        render: (_: string, record: ArchivedResource) => <Space>{record?.attributesCount ?? 0}</Space>,
        sorter: (a: ArchivedResource, b: ArchivedResource) => (b.attributesCount ?? 0) - (a.attributesCount ?? 0),
      },
      {
        title: t('GLOBAL.FIELDS'),
        dataIndex: 'fields',
        render: (_: string, record: ArchivedResource) => <Space>{(record?.fields || []).length}</Space>,
        sorter: (a: ArchivedResource, b: ArchivedResource) => (b.fields || []).length - (a.fields || []).length,
      },
      {
        title: t('GLOBAL.VISIBLE'),
        dataIndex: 'displayWhenFreeClocking',
        render: (_: string, record: ArchivedResource) => {
          return <span>{record?.displayWhenFreeClocking ? t('GLOBAL.YES') : t('GLOBAL.NO')}</span>;
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (_: string, record: ArchivedResource) =>
          record.archived ? <TableRowActions onRestore={() => onRestore(record)} /> : null,
      },
    ]);
  }, []);

  return { columns };
};
