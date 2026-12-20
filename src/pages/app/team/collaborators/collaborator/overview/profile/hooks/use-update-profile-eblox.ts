import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { updateProfileEblox } from '../api';
import { V4ProfileEbloxUpdatePayload } from '../types/profile.types';

export const useUpdateProfileEblox = (userRecordId: string) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-profile-eblox', userRecordId],
    mutationFn: (payload: V4ProfileEbloxUpdatePayload) => updateProfileEblox(userRecordId, payload),
    onSuccess: (eblox) => {
      client.setQueryData(['get-profile-eblox', userRecordId], eblox);
    },
  });

  return {
    updateProfileEblox: mutate,
    isLoading,
  };
};
