import { useAppState } from '@/hooks/use-app-state';
import DrawerBonus from '@/pages/app/components/drawers/Bonus';
import { IUserBonus } from '@/types/bonuses/bonus.model';
import { IHrHistory } from '@/types/hr/history.model';
import { IUser } from '@/types/user.model';
import { convertUtcToTimezoneDateAndTime, handleError } from '@/utils';
import { Button, Table } from 'antd';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  hrHistory: IHrHistory[];
  user?: IUser;
}

const Bonus: React.FC<Props> = ({ className, user, hrHistory }) => {
  const { t } = useTranslation();
  const { activeDepartment, bonusTemplates } = useAppState();
  const [userBonus, setUserBonus] = useState<IUserBonus[]>([]);
  const [columns, setColumns] = useState<any[]>([]);
  const [activeUserBonus, setActiveUserBonus] = useState<IUserBonus | null>(null);
  const [drawerUserBonusVisible, setDrawerUserBonusVisible] = useState<boolean>(false);

  useEffect(() => {
    setColumns([
      {
        title: 'ID',
        dataIndex: 'id',
      },
      {
        title: t('USERS.HR_HISTORY.TITLE'),
        dataIndex: 'hr_history_id',
        render: (historyId: string) => {
          return historyId;
        },
      },
      {
        title: t('GLOBAL.BONUS_TEMPLATE'),
        dataIndex: 'bonus_template_id',
        render: (bonusTemplateId: string) => {
          const bonusTemplate = bonusTemplates.find((bonusTemplate) => bonusTemplate.id == bonusTemplateId);
          if (!bonusTemplate) return '-';
          return `${bonusTemplate.name} (${bonusTemplate.code})`;
        },
      },
      {
        title: t('GLOBAL.AMOUNT'),
        dataIndex: 'amount',
      },
      {
        title: 'Date',
        dataIndex: 'date',
        render: (date: string) => {
          if (!date) return '-';
          return convertUtcToTimezoneDateAndTime(date, activeDepartment, 'L');
        },
      },
    ]);
  }, [bonusTemplates, hrHistory]);

  useEffect(() => {
    if (!user) return;
    getUserBonus();
  }, [user]);

  const getUserBonus = () => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/users/${user?.recordId}/hr/bonus`, {
        params: { departmentId: activeDepartment?.id },
      })
      .then(({ data }) => {
        setUserBonus(data);
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const onRow = (userBonus: IUserBonus) => {
    return {
      onClick: () => {
        setActiveUserBonus(userBonus);
        setDrawerUserBonusVisible(true);
      },
    };
  };

  const onClose = () => {
    setActiveUserBonus(null);
    setDrawerUserBonusVisible(false);
    getUserBonus();
  };

  const onAddNewUserBonus = () => {
    setDrawerUserBonusVisible(true);
  };

  return (
    <div className={className}>
      <div className="header">
        <h4>{t('USERS.BONUS.TITLE')}</h4>
        <Button size="middle" type="primary" onClick={onAddNewUserBonus}>
          <i className="icon-plus" /> {t('USERS.BONUS.ADD_BONUS')}
        </Button>
      </div>
      <Table columns={columns} dataSource={userBonus} rowClassName={'row-clickable'} onRow={onRow} />
      <DrawerBonus
        visible={drawerUserBonusVisible}
        onClose={onClose}
        hrHistory={hrHistory}
        user={user}
        activeUserBonus={activeUserBonus}
      />
    </div>
  );
};

export default styled(Bonus)`
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
`;
