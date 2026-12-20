import { client } from '@/ReactQueryProvider';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getUserNotifications, updateNotification } from '../api';
import { v4Notifications, v4NotificationUpdatePayload } from '../types';

export const useUserNotifications = (
  userId: string,
): {
  userNotifications: v4Notifications[];
  loading: boolean;
} => {
  const { data: userNotifications = [], isLoading: loading } = useQuery({
    queryKey: ['get-user-notifications', userId],
    queryFn: () => getUserNotifications(userId),
  });

  return {
    userNotifications,
    loading,
  };
};

export const useNotificationUpdate = (userId: string, onSuccess: () => void) => {
  const { mutate, isLoading: loading } = useMutation({
    mutationKey: ['update-notification'],
    mutationFn: (payload: v4NotificationUpdatePayload) => updateNotification(userId, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-user-notifications'] });
      onSuccess();
    },
  });

  return {
    updateNotification: mutate,
    loading,
  };
};
