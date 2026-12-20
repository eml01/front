import { client } from '@/ReactQueryProvider';
import { clearAllNotifications } from '../api';
import { useMutation } from '@tanstack/react-query';

export const useClearAllNotifications = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['clear-all-notifications'],
    mutationFn: () => clearAllNotifications(),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['get-all-notifications'] }),
        client.invalidateQueries({ queryKey: ['get-all-unread-notifications'] }),
      ]);
    },
  });

  return {
    clearAllNotifications: mutate,
    isLoading,
  };
};
