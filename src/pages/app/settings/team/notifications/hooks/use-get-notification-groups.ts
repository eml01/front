import { V4Notifications } from '../types';
import { getNotificationGroups } from '../api';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useGetNotificationGroups = () => {
  const { activeDepartmentId } = useAppState();
  const { data = [], isLoading } = useQuery({
    queryKey: ['get-notification-groups', activeDepartmentId],
    queryFn: () => getNotificationGroups(),
  });

  return {
    notificationGroups: data as V4Notifications[],
    isLoading,
  };
};
