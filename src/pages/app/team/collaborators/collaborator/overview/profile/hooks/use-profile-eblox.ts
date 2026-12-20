import { useQuery } from '@tanstack/react-query';
import { getProfileEblox } from '../api';

export const useProfileEblox = (userRecordId: string) => {
  const { data: eblox = null, isLoading: loadingEblox } = useQuery({
    queryKey: ['get-profile-eblox', userRecordId],
    queryFn: () => getProfileEblox(userRecordId),
  });

  return {
    eblox,
    loadingEblox,
  };
};
