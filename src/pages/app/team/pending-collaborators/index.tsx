import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import { BackTop, Table } from 'antd';
import TableView from '@/layouts/TableView';
import Axios from 'axios';
import { IUser } from '@/types/user.model';
import moment from 'moment';
import { useTranslation } from 'react-i18next';
import { handleError } from '@/utils';
import { usePendingCollaborators } from './hooks';
import { useAppState } from '@/hooks/use-app-state';

const AppTeamPendingCollaboratorsPage: React.FC = () => {
  const { activeDepartmentId } = useAppState();
  const [users, setUsers] = useState<IUser[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<IUser[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const { i18n } = useTranslation(undefined, { useSuspense: false });
  const { columns } = usePendingCollaborators();

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  useEffect(() => {
    if (!location?.pathname) {
      return;
    }
    let mounted = true;
    getUsers();

    return () => {
      mounted = false;
    };
  }, [location]);

  const getUsers = () => {
    setIsLoading(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/users`, {
      params: {
        departmentId: activeDepartmentId,
        pending: true,
      },
    })
      .then((response) => {
        const { users } = response.data;
        setUsers(users);
        setFilteredUsers(users);
        setIsLoading(false);
      })
      .catch((error) => {
        setIsLoading(false);
        handleError(error);
      });
  };

  const onSearchChange = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    if (users) {
      const filteredUsers = users.filter((user) => {
        return user?.displayName?.toLowerCase().includes(value.toLowerCase());
      });
      setFilteredUsers(filteredUsers);
    } else {
      setFilteredUsers([]);
    }
  };

  const rowSelection = {
    onChange: (keys: React.Key[], users: IUser[]) => {
      setSelectedUsers(users.map((user) => user.recordId!));
    },
  };

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <Header
        onSearchChange={onSearchChange}
        disabled={isLoading}
        selectedUsers={selectedUsers}
        setSelectedUsers={setSelectedUsers}
        getUsers={getUsers}
      />
      <Table
        loading={isLoading}
        dataSource={filteredUsers}
        columns={columns}
        rowKey="recordId"
        pagination={false}
        rowSelection={{
          type: 'checkbox',
          ...rowSelection,
        }}
      />
    </TableView>
  );
};

export default AppTeamPendingCollaboratorsPage;
