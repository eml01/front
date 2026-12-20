import React, { useEffect, useState } from 'react';
import { Image, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { IResource } from '@/types/resource.model';
import { IAttribut } from '@/types/attribut.model';

export const useTeamResourcesTable = (
  resource: IResource | null,
  onChangeFilteredAttributes: (attributes: IAttribut[] | null) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    const columnsToAdd: any[] = [
      {
        dataIndex: 'name',
        title: t('GLOBAL.NAME'),
        render: (text: any, record: any) => {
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
        sorter: (a: any, b: any) => a.name?.localeCompare(b.name),
      },
    ];

    const fields = resource?.fields || [];
    onChangeFilteredAttributes(resource?.attributes || []);

    if (resource?.resourceType === 'TOOL') {
      columnsToAdd.push({
        title: t('GLOBAL.CODE_TYPE'),
        dataIndex: 'codeType',
        sorter: (a: any, b: any) => a.codeType?.localeCompare(b.codeType),
      });
    }

    for (let i = 1; i < fields.length; i++) {
      const { id, label } = fields[i];
      columnsToAdd.push({
        title: label,
        dataIndex: `field_${id}`,
        render: (text: any, record: any) => {
          const value = record.fields?.find((x: any) => x.id === id)?.value;
          return <Space>{value}</Space>;
        },
        sorter: (a: any, b: any) => {
          const aValue: string | undefined = a.fields?.find((x: any) => x.id === id)?.value;
          if (aValue) {
            const bValue: string | undefined = b.fields?.find((x: any) => x.id === id)?.value;
            return bValue ? aValue.localeCompare(bValue) : 0;
          } else {
            return -1;
          }
        },
      });
    }

    setColumns(columnsToAdd);
  }, [resource]);
  
  return { columns };
};
