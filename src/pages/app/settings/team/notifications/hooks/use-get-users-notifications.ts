import { getUsersNotifications } from '../api';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { UserNotificationsFilterType, V4UserNotificationsResponse } from '../types';

export const useGetUsersNotifications = (notificationGroup: number | null, params?: UserNotificationsFilterType) => {
  const { activeDepartmentId } = useAppState();
  const { data = {}, isLoading } = useQuery({
    queryKey: ['get-users-notifications', activeDepartmentId, notificationGroup, params?.page, params?.search],
    queryFn: () => getUsersNotifications(notificationGroup!, params),
    enabled: notificationGroup !== null,
  });

  return {
    usersNotifications: data as V4UserNotificationsResponse,
    isLoading,
  };
};
