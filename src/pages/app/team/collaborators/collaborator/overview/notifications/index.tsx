import React, { FC } from 'react';
import { IUser } from '@/types/user.model';
import { useUserNotifications } from './hooks';
import { NotificationGroups } from './components';

type NotificationsProps = {
  user: IUser;
};

const Notifications: FC<NotificationsProps> = ({ user }) => {
  const { userNotifications, loading } = useUserNotifications(user.recordId!);

  return <NotificationGroups data={userNotifications} loading={loading} userId={user?.recordId ?? ''} />;
};

export default Notifications;
