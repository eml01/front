import { useQuery } from '@tanstack/react-query';
import { getProfile } from '../api';
import { V4GetProfileResponse } from '../types/profile.types';

export const useProfile = (userRecordId: string, enabled: boolean = true, onSuccess?: (profile: V4GetProfileResponse) => void) => {
  const { data: profile = null, isLoading: loadingProfile } = useQuery({
    queryKey: ['get-profile', userRecordId],
    queryFn: () => getProfile(userRecordId),
    onSuccess: (data) => {
      onSuccess?.(data);
    },
    enabled,
  });

  return {
    profile,
    loadingProfile,
  };
};
