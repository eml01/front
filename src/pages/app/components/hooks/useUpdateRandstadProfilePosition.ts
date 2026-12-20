import { useMutation } from '@tanstack/react-query';
import { updateRandstadProfilePosition } from '../api';

export const useUpdateRandstadProfilePosition = (
  profileId: string | undefined,
  onSuccess?: () => void,
  onError?: () => void,
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-randstad-profile-position', profileId],
    mutationFn: (randstadPositionId: string | null) => updateRandstadProfilePosition(profileId!, randstadPositionId),
    onSuccess,
    onError,
  });

  return { updatePosition: mutate, isLoading };
};
