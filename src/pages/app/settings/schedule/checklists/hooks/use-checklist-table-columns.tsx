import React, { useEffect, useState } from 'react';
import { V4Checklist } from '../types';
import { useDeleteChecklist } from '../hooks';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';
import { Button, message, Popconfirm, Popover, Space } from 'antd';

const TYPE_TRANSLATION_KEY: Record<string, string> = {
  BOOLEAN: 'settings.checklists.true-false',
  YES_NO: 'settings.checklists.yes-no',
  NUMERIC: 'settings.checklists.number',
  PHOTO: 'settings.checklists.photo',
  TEXT: 'settings.checklists.text',
};

export const useChecklistTableColumns = (onEdit: (checklist: V4Checklist) => void) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { deleteChecklist, isLoading } = useDeleteChecklist(() => {
    message.success(t('settings.checklists.template-deleted'));
  });

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.ID'),
        dataIndex: 'id',
        sorter: (a: V4Checklist, b: V4Checklist) => a.id.localeCompare(b.id),
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        sorter: (a: V4Checklist, b: V4Checklist) => a.name?.localeCompare(b.name),
      },
      {
        title: t('GLOBAL.TASKS'),
        dataIndex: 'items',
        render: (items: any[]) => {
          return (
            <Popover
              content={
                <ul style={{ paddingLeft: '20px', marginBottom: '3px' }}>
                  {items.map((i) => (
                    <li key={i.id ?? i.label} style={{ marginBottom: 4 }}>
                      <span style={{ maxWidth: 200 }}>{i.label}</span>
                      <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>
                        {t(TYPE_TRANSLATION_KEY[i.type] ?? i.type)}
                        {i.isRequired && <span style={{ marginLeft: 6 }}>· {t('general.required')}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              }
            >
              {items.length} {t('GLOBAL.TASKS')}
            </Popover>
          );
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: V4Checklist) => (
          <Space size="middle">
            <Button className="green" onClick={() => onEdit(record)} type="text">
              {t('GLOBAL.EDIT')}
            </Button>
            <Popconfirm
              title={t('settings.checklists.delete-template-confirmation')}
              onConfirm={() => deleteChecklist(record.id)}
              okText={t('GLOBAL.YES')}
              cancelText={t('GLOBAL.CANCEL')}
            >
              <Button className="red" type="text" loading={isLoading}>
                {t('GLOBAL.REMOVE')}
              </Button>
            </Popconfirm>
          </Space>
        ),
      },
    ]);
  }, []);

  return columns;
};
