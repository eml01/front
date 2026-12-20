import React, { useEffect, useState } from 'react';
import TableRowActions from '../components/TableRowActions';
import { IUser } from '@/types/user.model';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';

export const useDeactivatedUsersTable = (
  onWantToActivate: (userId: string) => void,
  onDeletedPermanently: () => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.FIRSTNAME'),
        dataIndex: 'firstname',
        sorter: (a: any, b: any) => a.firstname?.localeCompare(b.firstname),
      },
      {
        title: t('GLOBAL.LASTNAME'),
        dataIndex: 'lastname',
        sorter: (a: any, b: any) => a.lastname?.localeCompare(b.lastname),
      },
      {
        title: t('GLOBAL.EMAIL'),
        dataIndex: 'email',
        sorter: (a: any, b: any) => a.email?.localeCompare(b.email),
      },
      {
        dataIndex: 'action',
        align: 'right' as AlignType,
        render: (text: string, record: IUser) => (
          <TableRowActions
            user={record}
            onActivate={() => onWantToActivate(record.recordId!)}
            onDeletedPermanently={onDeletedPermanently}
          />
        ),
      },
    ]);
  }, []);

  return { columns };
};
