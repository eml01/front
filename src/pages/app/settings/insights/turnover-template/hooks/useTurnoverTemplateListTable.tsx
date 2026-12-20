import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Popconfirm, Tag } from 'antd';
import { useAppState } from '@/hooks/use-app-state';
import { ColumnsType } from 'antd/es/table/interface';
import { V4TurnoverTemplateResponse } from '../types';

export const useTurnoverTemplateListTable = (
  deleteLoading: boolean,
  onDeleteTemplate: (templateId: string) => void,
) => {
  const [columns, setColumns] = useState<ColumnsType<V4TurnoverTemplateResponse>>([]);
  const { t } = useTranslation();
  const { sections } = useAppState();

  useEffect(() => {
    setColumns([
      {
        dataIndex: 'name',
        title: 'Name',
        width: '100%',
      },
      {
        dataIndex: 'extra',
        render: (_, record: V4TurnoverTemplateResponse) => {
          const section = sections.find((s) => s.id === record.section_id);
          return (
            <div className="template-actions-wrapper">
              {record.is_default && <Tag color={'blue'}>{t('GLOBAL.DEFAULT')}</Tag>}
              {section && <Tag color={section.background}>{section.name}</Tag>}
              <Popconfirm
                title={t('GLOBAL.ARE_YOU_SURE?')}
                onConfirm={(e) => {
                  e?.stopPropagation();
                  e?.preventDefault();
                  onDeleteTemplate(record.id);
                }}
                onCancel={(e) => e?.stopPropagation()}
              >
                <Button type="primary" danger disabled={deleteLoading} onClick={(e) => e.stopPropagation()}>
                  <i className="icon-trash-empty" />
                </Button>
              </Popconfirm>
            </div>
          );
        },
      },
    ]);
  }, [deleteLoading]);

  return { columns };
};
