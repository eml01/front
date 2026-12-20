import React, { useEffect, useState } from 'react';
import TableRowActions from '../components/TableRowActions';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';
import { ICustomHrCode } from '@/types/custom-hr-code.model';

export const useSocSecTable = (onEdit: (record: ICustomHrCode) => void, onWantToDelete: (id: string) => void) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.HR_CODE_SHORT'),
        dataIndex: 'hr_code',
      },
      {
        title: t('GLOBAL.CODE'),
        dataIndex: 'code',
      },
      {
        title: t('GLOBAL.DESCRIPTION'),
        dataIndex: 'name',
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'action',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (text: string, record: ICustomHrCode) => (
          <TableRowActions onEdit={() => onEdit(record)} onDelete={() => onWantToDelete(record.id!)} />
        ),
      },
    ]);
  }, []);

  return { columns };
};
