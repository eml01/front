import api from '@/api';
import {
  BulkSaveUserNotificationsPayload,
  BulkUpdateNotificationGroupPayload,
  UpdateUserGroupNotificationPayload,
  UpdateUserNotificationPayload,
  V4Notifications,
  V4UserNotificationsResponse,
} from '../types';

export const getNotificationGroups = async () => {
  const { response } = await api<{ data: V4Notifications[] }>(`settings/notification-groups`);
  return response.data;
};

export const getUsersNotifications = async (notificationGroup: number, params?: Pick<UserNotificationsFilterType, 'search'>) => {
  const queryParams = new URLSearchParams();

  if (params?.search) queryParams.append('query', params.search);

  const queryString = queryParams.toString();
  const endpoint = `settings/notification-groups/${notificationGroup}/users-notifications${
    queryString ? `?${queryString}` : ''
  }`;

  const { response } = await api<V4UserNotificationsResponse>(endpoint);
  return response;
};

export const updateUserGroupNotification = async (
  userId: string,
  notificationGroup: number,
  payload: UpdateUserGroupNotificationPayload,
) => {
  const { response } = await api<null>(`settings/notifications/${userId}/${notificationGroup}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const updateUserNotification = async (
  userId: string,
  notificationGroup: number,
  notificationName: string,
  payload: UpdateUserNotificationPayload,
) => {
  const { response } = await api<null>(
    `settings/notifications/${userId}/${notificationGroup}/${notificationName}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return response;
};

export const bulkUpdateGroupNotifications = async (payload: BulkUpdateNotificationGroupPayload) => {
  const { response } = await api<null>(`settings/notifications`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const bulkSaveUserNotifications = async (payload: BulkSaveUserNotificationsPayload) => {
  const { response } = await api<null>(`settings/notifications/bulk`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};
