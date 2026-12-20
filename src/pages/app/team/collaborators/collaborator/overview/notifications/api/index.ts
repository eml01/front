import api from '@/api';
import { v4Notifications, v4NotificationUpdatePayload } from '../types';

export const getUserNotifications = async (userId: string) => {
  const { response } = await api<{ data: v4Notifications[] }>(`profile/${userId}/notifications`);
  return response.data;
};

export const updateNotification = async (userId: string, payload: v4NotificationUpdatePayload) => {
  const { response } = await api<{ data: v4Notifications }>(`profile/${userId}/notifications`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  return response.data;
};
