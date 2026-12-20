import { getUser } from '../api';
import { handleError } from '@/utils';
import { UserResponse } from '../types';
import { client } from '@/ReactQueryProvider';
import { useAppState } from '@/hooks/use-app-state';

export const useRefetchUser = (userId: string) => {
  const { activeDepartmentId } = useAppState();

  return (onSuccess?: (data: UserResponse) => void) => {
    client
      .fetchQuery({
        queryKey: ['get-user', activeDepartmentId, userId],
        queryFn: () => getUser(userId),
      })
      .then((data) => onSuccess?.(data))
      .catch((error) => handleError(error));
  };
};
