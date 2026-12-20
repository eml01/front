import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getUsersNotifications } from '../api';
import { V4UserNotifications } from '../types';

export const useGetAllUsersNotifications = (groupId: number | null) => {
  const { activeDepartmentId } = useAppState();

  const { data = [], isLoading } = useQuery<V4UserNotifications[]>({
    queryKey: ['get-all-users-notifications', activeDepartmentId, groupId],
    queryFn: async () => {
      const response = await getUsersNotifications(groupId!);
      return response.data;
    },
    enabled: groupId !== null,
  });

  return { users: data, isLoading };
};
