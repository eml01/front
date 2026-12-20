import DrawerHrHistory from '@/pages/app/components/drawers/HrHistory';
import AppContext from '@/pages/app/context';
import { IHrHistory } from '@/types/hr/history.model';
import { IUser } from '@/types/user.model';
import { convertUtcToTimezoneDateAndTime } from '@/utils';
import { Button, Table, Tooltip } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  hrHistory: IHrHistory[];
  user?: IUser;
  getHrHistory: () => void;
}

const History: React.FC<Props> = ({ className, hrHistory, user, getHrHistory }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment, activeDepartmentId, userCategories },
  } = useContext(AppContext);

  const [columns, setColumns] = useState<any[]>([]);
  const [activeHrHistory, setActiveHrHistory] = useState<IHrHistory | null>(null);
  const [drawerHrHistoryVisible, setDrawerHrHistoryVisible] = useState<boolean>(false);

  useEffect(() => {
    setColumns([
      {
        title: 'ID',
        dataIndex: 'id',
      },
      {
        title: t('GLOBAL.NAME'),
        dataIndex: 'name',
        render: (name: string) => {
          if (!name) return '-';
          return name;
        },
      },
      {
        title: t('GLOBAL.START'),
        dataIndex: 'start',
        render: (start: string) => {
          return convertUtcToTimezoneDateAndTime(start, activeDepartment, 'L');
        },
      },
      {
        title: t('GLOBAL.END'),
        dataIndex: 'end',
        render: (end: string) => {
          if (!end) return '-';
          return convertUtcToTimezoneDateAndTime(end, activeDepartment, 'L');
        },
      },
      {
        title: t('USERS.EXIT.REASON'),
        dataIndex: 'exit_reason',
        render: (reason: string | null, record: IHrHistory) => {
          if (!reason) return '-';
          const label = t(`USERS.EXIT.REASONS.${reason}`);
          return record.exit_note ? <Tooltip title={record.exit_note}>{label}</Tooltip> : label;
        },
      },
      {
        title: t('GLOBAL.STATUS'),
        dataIndex: 'user_category_id',
        render: (_: string, record: IHrHistory) => {
          if (!record.user_category_id) return '-';
          const found = userCategories.find((uc) => uc.id == record.user_category_id);
          if (!found) return;
          return found.name;
        },
      },
    ]);
  }, [userCategories, activeDepartment]);

  const onRow = (hrHistory: IHrHistory) => {
    return {
      onClick: () => {
        setActiveHrHistory(hrHistory);
        setDrawerHrHistoryVisible(true);
      },
    };
  };

  const onClose = () => {
    setActiveHrHistory(null);
    setDrawerHrHistoryVisible(false);
    getHrHistory();
  };

  const onAddNewHistory = () => {
    setDrawerHrHistoryVisible(true);
  };

  if (history.length == 0) return <></>;

  return (
    <div className={className}>
      <div className="header">
        <h4>{t('USERS.HR_HISTORY.TITLE')}</h4>
        <Button size="middle" type="primary" onClick={onAddNewHistory}>
          <i className="icon-plus" /> {t('USERS.HR_HISTORY.ADD_HR_HISTORY')}
        </Button>
      </div>
      <Table dataSource={hrHistory} columns={columns} rowClassName={'row-clickable'} onRow={onRow} pagination={{ hideOnSinglePage: true }} />
      <DrawerHrHistory visible={drawerHrHistoryVisible} onClose={onClose} hrHistory={activeHrHistory} user={user} />
    </div>
  );
};

export default styled(History)`
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
`;
