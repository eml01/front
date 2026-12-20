import React, { useEffect, useState } from 'react';
import { Button } from 'antd';
import { IUser } from '@/types/user.model';
import { useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlignType } from '@/types/alignType.model';

export const usePendingCollaborators = () => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const history = useHistory();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.FIRSTNAME'),
        dataIndex: 'firstname',
        sorter: (a: IUser, b: IUser) => a.firstname?.localeCompare(b?.firstname || '') || 0,
      },
      {
        title: t('GLOBAL.LASTNAME'),
        dataIndex: 'lastname',
        sorter: (a: IUser, b: IUser) => a.lastname?.localeCompare(b?.lastname || '') || 0,
      },
      {
        title: t('GLOBAL.EMAIL'),
        dataIndex: 'email',
        sorter: (a: IUser, b: IUser) => a.email?.localeCompare(b?.email || '') || 0,
      },
      {
        title: t('GLOBAL.PHONE'),
        dataIndex: 'phone',
      },
      {
        dataIndex: 'actions',
        displayName: 'actions',
        align: 'right' as AlignType,
        render: (_text: string, user: IUser) => (
          <Button
            type="primary"
            onClick={() => history.push(`/app/team/collaborators/${user.recordId}/profile/profile-details`)}
          >
            {t('GLOBAL.TREAT')}
          </Button>
        ),
      },
    ]);
  }, []);

  return { columns };
};
