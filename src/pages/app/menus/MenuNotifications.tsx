import { useAppState } from '@/hooks/use-app-state';
import { Button, Dropdown, Menu, Pagination, Tabs } from 'antd';
import moment from 'moment';
import React, { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import {
  useClearAllNotifications,
  useClearPageNotifications,
  useGetAllNotifications,
  useGetAllUnreadNotifications,
  useMarkNotificationAsRead,
} from '../components/hooks';
import MenuNotificationList from './MenuNotificationList';

type MenuNotificationsProps = {
  className?: string;
  showNotification: boolean;
  setShowNotification: React.Dispatch<React.SetStateAction<boolean>>;
};

const MenuNotifications: FC<MenuNotificationsProps> = ({
  showNotification,
  setShowNotification,
  className,
  ...otherProps
}) => {
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const { markNotificationAsRead } = useMarkNotificationAsRead();
  const { clearPageNotifications } = useClearPageNotifications();
  const { clearAllNotifications } = useClearAllNotifications();
  const { notifications, isLoading: notificationsLoading } = useGetAllNotifications(
    page,
    tab === 'all' && showNotification,
  );
  const { notifications: unreadNotifications, isLoading: unreadNotificationsLoading } = useGetAllUnreadNotifications(
    page,
    tab === 'unread' && showNotification,
  );
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const { badges, dispatch } = useAppState();

  useEffect(() => {
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  const onClearPageNotifications = () => {
    if (notifications?.data.length) {
      clearPageNotifications(notifications.data.map((n) => n.id));
    }
    onClose();
  };

  const onClearAllNotifications = () => {
    clearAllNotifications();
    onClose();
    dispatch({
      type: 'SET_BADGES',
      payload: {
        ...badges,
        notifications: {
          unread: 0,
        },
      },
    });
  };

  const onReadNotification = (notificationId: string) => {
    markNotificationAsRead(notificationId);
    onClose();
  };

  const onClose = () => {
    setPage(1);
    setShowNotification(false);
  };

  return (
    <div className={className}>
      <div className={'header'}>
        <Tabs
          defaultActiveKey={'all'}
          onChange={(t: any) => {
            setTab(t);
            setPage(1);
          }}
        >
          <Tabs.TabPane tab={t('GLOBAL.ALL')} key={'all'} />
          <Tabs.TabPane tab={t('NOTIFS.UNREAD')} key={'unread'} />
        </Tabs>
        {!!(tab === 'all' ? notifications : unreadNotifications)?.data?.length && (
          <div className={'header-actions'}>
            <Pagination
              simple
              pageSize={5}
              size={'small'}
              current={page}
              onChange={(p) => setPage(p)}
              total={(tab === 'all' ? notifications : unreadNotifications)?.meta.total}
            />
            <Dropdown
              trigger={['click']}
              overlay={
                <Menu>
                  <Menu.Item onClick={onClearPageNotifications}>{t('NOTIFS.MARK_PAGE_AS_READ')}</Menu.Item>
                  <Menu.Item onClick={onClearAllNotifications}>{t('NOTIFS.MARK_ALL_AS_READ')}</Menu.Item>
                </Menu>
              }
            >
              <Button type={'text'}>
                <i className={'icon-ellipsis'} />
              </Button>
            </Dropdown>
          </div>
        )}
      </div>
      <Menu className={'menu-wrapper'} {...otherProps}>
        <MenuNotificationList
          onReadNotification={onReadNotification}
          loading={tab === 'all' ? notificationsLoading : unreadNotificationsLoading}
          notifications={tab === 'all' ? notifications?.data : unreadNotifications?.data}
        />
      </Menu>
    </div>
  );
};

const MenuNotificationsStyled = styled(MenuNotifications)`
  box-shadow: 0 0 40px rgba(39, 49, 64, 0.29);
  margin-right: 14px;
  margin-top: 20px;

  .ant-tabs {
    width: 160px;
  }

  .header {
    display: flex;
    background: white;
    border-bottom: 1px solid #dcdcdc;
  }

  .ant-tabs-nav {
    margin: 0;
    padding-left: 20px;
  }

  .menu-wrapper {
    max-height: 400px;
    overflow-y: auto;
  }

  .ant-dropdown-menu {
    padding: 0;
    box-shadow: none;
  }

  .header-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-left: auto;
    margin-right: 10px;

    i:before {
      transform: rotate(90deg);
    }
  }
`;

export default MenuNotificationsStyled;
