import { client } from '@/ReactQueryProvider';
import { clearPageNotifications } from '../api';
import { useMutation } from '@tanstack/react-query';

export const useClearPageNotifications = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['clear-page-notifications'],
    mutationFn: (notificationIds: string[]) => clearPageNotifications(notificationIds),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['get-all-notifications'] }),
        client.invalidateQueries({ queryKey: ['get-all-unread-notifications'] }),
      ]);
    },
  });

  return {
    clearPageNotifications: mutate,
    isLoading,
  };
};
