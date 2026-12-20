import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getUpdateProPreferenceDetails } from '../api';
import { V4UpdateProPreferencesResponse } from '../types/profile.types';

export const useUpdateProPreferenceDetails = () => {
  const { activeDepartmentId } = useAppState();
  const { data: updateProPreferenceDetails = {}, isLoading: loadingUpdateProPreferenceDetails } = useQuery({
    queryKey: ['get-update-pro-preference-details', activeDepartmentId],
    queryFn: () => getUpdateProPreferenceDetails(),
  });

  return {
    updateProPreferenceDetails: updateProPreferenceDetails as V4UpdateProPreferencesResponse,
    loadingUpdateProPreferenceDetails,
  };
};
