import DrawerUser from '@/pages/app/components/drawers/User';
import colors from '@/styles/colors';
import { IUser } from '@/types/user.model';
import { Layout, List, Tabs } from 'antd';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import UserListItem from './UserListItem';
import UserListSearch from './UserListSearch';
import { useAppState } from '@/hooks/use-app-state';

const { Sider } = Layout;

interface Props {
  className?: string;
  user: IUser | undefined;
  currentTab: string;
}

const UserList: React.FC<Props> = ({ className, user, currentTab }) => {
  const { users, inactiveUsers, loadingUsers, dispatch } = useAppState();
  const { t } = useTranslation(undefined, { useSuspense: true });
  const [filteredUsers, setFilteredUsers] = useState<IUser[]>([]);
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'INACTIVE' | string>('ACTIVE');
  const [filter, setFilter] = useState<string>('');
  const [showCreateUserDrawer, setShowCreateUserDrawer] = useState<boolean>(false);
  const history = useHistory();

  useEffect(() => {
    if (user?.pending && !user.active) {
      setActiveTab('INACTIVE');
    }
  }, [user]);

  const onRefChange = useCallback((node) => {
    if (node !== null) {
      (node as HTMLDivElement).scrollIntoView(true);
    }
  }, []);

  useEffect(() => {
    const filteredUsers = (activeTab === 'INACTIVE' ? inactiveUsers : users).filter(
      (user) => user.displayName && user.displayName!.toLowerCase().includes(filter.toLowerCase()),
    );
    setFilteredUsers(filteredUsers);
  }, [users, inactiveUsers, filter, activeTab]);

  const renderItem = (u: IUser) => {
    const selected = u.recordId === user?.recordId;
    return (
      <div
        ref={selected ? onRefChange : undefined}
        style={{ background: selected ? colors.blueLight : undefined, borderRadius: 8 }}
      >
        <UserListItem user={u} currentTab={currentTab} />
      </div>
    );
  };

  const onUserSave = (user: IUser) => {
    const usersCopy = [...users];
    usersCopy.push(user);

    const usersCopySorted = usersCopy.sort((a, b) => {
      if (a.lastname) {
        if (b.lastname) {
          if (a.lastname.toLowerCase() < b.lastname.toLowerCase()) {
            return -1;
          }
          if (a.lastname.toLowerCase() > b.lastname.toLowerCase()) {
            return 1;
          }
          return 0;
        }
        return 1;
      }
      return 0;
    });

    dispatch({
      type: 'SET_USERS',
      payload: usersCopySorted,
    });
    history.push(`/app/team/collaborators/${user.recordId}?newUser=true`);
  };

  return (
    <Sider className={className} width={300} theme="light">
      <Tabs
        style={{ fontSize: 16 }}
        centered
        activeKey={activeTab}
        size="small"
        tabBarStyle={{ margin: 20 }}
        onChange={(value) => setActiveTab(value)}
      >
        <Tabs.TabPane tab={t('USERS.ACTIVE')} key="ACTIVE">
          <div id="user_active_tab" style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 10 }}>
            <UserListSearch value={filter} onChange={(e) => setFilter(e.target.value)} />
            <List
              loading={loadingUsers}
              dataSource={filteredUsers}
              header={<UserListItem onClick={() => setShowCreateUserDrawer(true)} />}
              renderItem={renderItem}
              style={{ flexGrow: 1, overflow: 'auto' }} // Allow scrolling
            />
          </div>
        </Tabs.TabPane>

        <Tabs.TabPane tab={t('USERS.DISABLED')} key="INACTIVE">
          <div id="user_inactive_tab" style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: 10 }}>
            <UserListSearch value={filter} onChange={(e) => setFilter(e.target.value)} />
            <List
              loading={loadingUsers}
              dataSource={filteredUsers}
              renderItem={renderItem}
              style={{ flexGrow: 1, overflow: 'auto' }} // Allow scrolling
            />
          </div>
        </Tabs.TabPane>
      </Tabs>

      <DrawerUser
        user={null}
        visible={showCreateUserDrawer}
        onClose={() => setShowCreateUserDrawer(false)}
        onSave={onUserSave}
        openDrawer={() => setShowCreateUserDrawer(true)}
      />
    </Sider>
  );
};

export default styled(UserList)`
  .ant-tabs {
    display: flex;
    height: 100%;
    .ant-tabs-tab-btn {
      font-size: 16px;
    }
    .ant-tabs-content-holder {
      height: 100%;
      .ant-tabs-content {
        height: 100%;
        .ant-tabs-tabpane {
          display: flex;
          flex-direction: column;
          max-height: 100%;
          .ant-list {
            overflow: scroll;
          }
        }
      }
    }
    .ant-list-header {
      margin: 0;
      padding: 0;
      border: none;
    }
  }

  @media screen and (max-width: 900px) {
    display: none;
  }
`;
