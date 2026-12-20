import { handleError } from '@/utils';
import { updateAcertaProfile } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { V4AcertaProfileUpdatePayload } from '../types/profile.types';

export const useUpdateAcertaProfile = (userRecordId: string, onSuccess?: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-acerta-profile'],
    mutationFn: (payload: V4AcertaProfileUpdatePayload) => updateAcertaProfile(userRecordId, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-profile', userRecordId] });
      onSuccess?.();
    },
    onError: (error) => handleError(error),
  });

  return {
    updateAcertaProfile: mutate,
    isLoading,
  };
};
