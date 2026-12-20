import React, { useEffect, useState } from 'react';
import colors from '@/styles/colors';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';
import { useAppState } from '@/hooks/use-app-state';
import { Button } from 'antd';
import { V4ShiftTemplateResponse } from '../types';

export const useScheduleTemplatesTable = (
  onEdit: (template: V4ShiftTemplateResponse) => void,
  onWantToDelete: (shiftTemplateId: string) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { sections } = useAppState();

  useEffect(() => {
    setColumns([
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
        title: t('GLOBAL.SECTION'),
        dataIndex: 'sectionId',
        render: (text: string, record: V4ShiftTemplateResponse) => {
          const section = sections.find((x) => x.id === record.sectionId);
          return section ? <span>{section!.name}</span> : null;
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: V4ShiftTemplateResponse) => (
          <>
            <Button
              type="text"
              onClick={(e) => {
                onEdit(record);
                e.stopPropagation();
              }}
            >
              <span style={{ color: colors.green, fontWeight: 'normal' }}>
                {t('GLOBAL.EDIT')}
              </span>
            </Button>
            <Button
              type="text"
              onClick={(e) => {
                onWantToDelete(record.id);
                e.stopPropagation();
              }}
            >
              <span style={{ color: colors.red, fontWeight: 'normal' }}>
                {t('GLOBAL.REMOVE')}
              </span>
            </Button>
          </>
        ),
      },
    ]);
  }, [sections]);

  return { columns };
};
