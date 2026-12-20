import { updateUPUser } from '../api';
import { handleError } from '@/utils';
import { useMutation } from '@tanstack/react-query';
import { V4UpdateProUserUpdatePayload } from '../types/profile.types';

export const useUpdateUpUser = (userId: string, onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-up-user'],
    mutationFn: (payload: V4UpdateProUserUpdatePayload) => updateUPUser(userId, payload),
    onSuccess,
    onError: (error) => handleError(error),
  });

  return {
    updateUpUser: mutate,
    isLoading,
  };
};
