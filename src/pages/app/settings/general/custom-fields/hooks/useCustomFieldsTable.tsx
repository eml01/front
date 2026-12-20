import React, { useEffect, useState } from 'react';
import { Space } from 'antd';
import { IField } from '@/types/field.model';
import { useTranslation } from 'react-i18next';
import { MenuOutlined } from '@ant-design/icons';
import { AlignType } from '@/types/alignType.model';
import { SortableHandle } from 'react-sortable-hoc';

const DragHandle = SortableHandle(() => <MenuOutlined style={{ cursor: 'pointer', color: '#999' }} />);

export const useCustomFieldsTable = (
  onWantToDeleteField: (fieldId: string) => void,
  onChangeActiveField: (field: IField) => void,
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
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
      },
      {
        title: t('GLOBAL.MANDATORY'),
        dataIndex: 'mandatory',
        render: (text: string, record: IField) => {
          return <span>{record?.mandatory ? t('GLOBAL.YES') : t('GLOBAL.NO')}</span>;
        },
      },
      {
        title: t('GLOBAL.VISIBLE'),
        dataIndex: 'display',
        render: (text: string, record: IField) => {
          return <span>{record?.display ? t('GLOBAL.YES') : t('GLOBAL.NO')}</span>;
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'mandatory',
        align: 'right' as AlignType,
        render: (text: string, record: IField) => {
          return (
            <Space>
              <button className="green" onClick={() => onChangeActiveField(record)}>
                {t('GLOBAL.EDIT')}
              </button>
              <button disabled={record.locked} className="red" onClick={() => onWantToDeleteField(record.id!)}>
                {t('GLOBAL.REMOVE')}
              </button>
            </Space>
          );
        },
      },
    ]);
  }, []);

  return { columns };
};
