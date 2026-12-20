import React, { useEffect, useState } from 'react';
import TableRowActions from '../components/TableRowActions';
import { Image, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';
import { ArchivedAttribute, ArchivedResource } from '../types';

export const useArchivedAttributesTable = (
  resource: ArchivedResource | null,
  onRestore: (attribute: ArchivedAttribute) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    const columnsToAdd: any[] = [
      {
        dataIndex: 'name',
        title: t('GLOBAL.NAME'),
        render: (_: any, record: ArchivedAttribute) => {
          const src = record.image || 'error';
          return (
            <Space>
              <Image
                src={src}
                width={35}
                height={35}
                fallback={`${process.env.PUBLIC_URL}/img/image-placeholder.png`}
              />
              {record.name}
            </Space>
          );
        },
        sorter: (a: ArchivedAttribute, b: ArchivedAttribute) => (a.name || '').localeCompare(b.name || ''),
      },
    ];

    const fields = resource?.fields || [];

    if (resource?.resourceType === 'TOOL') {
      columnsToAdd.push({
        title: t('GLOBAL.CODE_TYPE'),
        dataIndex: 'codeType',
      });
    }

    for (let i = 1; i < fields.length; i++) {
      const { id, label } = fields[i];
      columnsToAdd.push({
        title: label,
        dataIndex: `field_${id}`,
        render: (_: any, record: ArchivedAttribute) => {
          const value = record.fields?.find((x) => x.id === id)?.value;
          return <Space>{value}</Space>;
        },
      });
    }

    if (!resource?.archived) {
      columnsToAdd.push({
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (_: string, record: ArchivedAttribute) => <TableRowActions onRestore={() => onRestore(record)} />,
      });
    }

    setColumns(columnsToAdd);
  }, [resource]);

  return { columns };
};
