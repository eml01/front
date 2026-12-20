import { handleError } from '@/utils';
import { updateEasyPayProfile } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { V4EasyPayProfileUpdatePayload } from '../types/profile.types';

export const useUpdateEasyPayProfile = (userRecordId: string, onSuccess?: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-easy-pay-profile'],
    mutationFn: (payload: V4EasyPayProfileUpdatePayload) => updateEasyPayProfile(userRecordId, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-profile', userRecordId] });
      onSuccess?.();
    },
    onError: error => handleError(error),
  });

  return {
    updateEasyPayProfile: mutate,
    isLoading,
  };
};

