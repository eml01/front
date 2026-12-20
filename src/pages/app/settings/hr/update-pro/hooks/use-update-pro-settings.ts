import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getUpdateProSettings } from '../api';
import { V4UpdateProSettings } from '../types';

export const useUpdateProSettings = () => {
  const { activeDepartmentId } = useAppState();
  const { data, isLoading } = useQuery({
    queryKey: ['get-update-pro-settings', activeDepartmentId],
    queryFn: () => getUpdateProSettings(),
  });

  return {
    settings: data as V4UpdateProSettings | undefined,
    isLoading,
  };
};
