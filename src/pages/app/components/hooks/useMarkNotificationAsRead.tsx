import { client } from '@/ReactQueryProvider';
import { markNotificationAsRead } from '../api';
import { useMutation } from '@tanstack/react-query';

export const useMarkNotificationAsRead = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['mark-notification-read'],
    mutationFn: (notificationId: string) => markNotificationAsRead(notificationId),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['get-all-notifications'] }),
        client.invalidateQueries({ queryKey: ['get-all-unread-notifications'] }),
      ]);
    },
  });

  return {
    markNotificationAsRead: mutate,
    isLoading,
  };
};
