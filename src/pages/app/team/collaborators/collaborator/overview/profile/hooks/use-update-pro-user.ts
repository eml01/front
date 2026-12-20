import { getUpdateProUser } from '../api';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { V4UpdateProUserResponse } from '../types/profile.types';

export const useUpdateProUser = (userRecordId: string) => {
  const { activeDepartmentId } = useAppState();
  const { data: updateProUser, isLoading: loadingUpdateProUser } = useQuery({
    queryKey: ['get-update-pro-user', userRecordId, activeDepartmentId],
    queryFn: () => getUpdateProUser(userRecordId),
  });

  return {
    updateProUser: updateProUser as V4UpdateProUserResponse,
    loadingUpdateProUser,
  };
};
