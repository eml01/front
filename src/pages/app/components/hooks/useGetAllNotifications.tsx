import { getAllNotifications } from '../api';
import { useQuery } from '@tanstack/react-query';

export const useGetAllNotifications = (page: number, enabled: boolean) => {
  const { data: notifications, isLoading } = useQuery({
    queryKey: ['get-all-notifications', page],
    queryFn: () => getAllNotifications(page),
    enabled,
    cacheTime: 0,
  });

  return {
    notifications,
    isLoading,
  };
};
