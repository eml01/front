import { useQuery } from '@tanstack/react-query';
import { getProfileHrContracts } from '../../api';

export const useProfileHrContracts = (userRecordId: string | undefined, dates: [moment.Moment, moment.Moment], page: number) => {
  const { data: profileHrContracts = null, isLoading: loading } = useQuery({
    queryKey: ['get-profile-hr-contracts', userRecordId, dates, page],
    queryFn: () => getProfileHrContracts(userRecordId, dates, page),
    enabled: !!userRecordId,
  });

  return {
    profileHrContracts,
    loading,
  };
};
