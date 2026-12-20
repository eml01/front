import { useQuery } from '@tanstack/react-query';
import { getAllUnreadNotifications } from '../api';

export const useGetAllUnreadNotifications = (page: number, enabled: boolean) => {
  const { data: notifications, isLoading } = useQuery({
    queryKey: ['get-all-unread-notifications', page],
    queryFn: () => getAllUnreadNotifications(page),
    enabled,
    cacheTime: 0,
  });

  return {
    notifications,
    isLoading,
  };
};
