import React, { FC } from 'react';
import { Menu, Spin } from 'antd';
import { useTranslation } from 'react-i18next';
import { V4Notification } from '../components/types';
import NotificationItem from '../components/NotificationItem';

type MenuNotificationListProps = {
  loading: boolean;
  onReadNotification: (notificationId: string) => void;
  notifications?: V4Notification[];
};

const MenuNotificationList: FC<MenuNotificationListProps> = ({ loading, notifications, onReadNotification }) => {
  const { t } = useTranslation();

  return (
    <Spin spinning={loading}>
      {notifications?.length ? (
        notifications
          .filter((n) => n && n.data.message !== 'REFRESH_DATA')
          .map((notification, index) => (
            <React.Fragment key={`notification_${index}`}>
              <Menu.Item key={`read_${index}`} onClick={() => onReadNotification(notification.id)}>
                <NotificationItem notification={notification} />
              </Menu.Item>
              <Menu.Divider />
            </React.Fragment>
          ))
      ) : (
        <Menu.Item key="notif">
          <div style={{ textAlign: 'center' }}>
            <h4 style={{ fontWeight: 'bold' }}>{t('NOTIFS.NO_NOTIF.TITLE')}</h4>
            <p>{t('NOTIFS.NO_NOTIF.DESCRIPTION')}</p>
          </div>
        </Menu.Item>
      )}
    </Spin>
  );
};

export default MenuNotificationList;
