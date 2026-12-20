import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getAcertaSettings } from '../api';

export const useAcertaSettings = () => {
  const { activeDepartmentId } = useAppState();
  const { data, isLoading } = useQuery({
    queryKey: ['get-acerta-settings', activeDepartmentId],
    queryFn: () => getAcertaSettings(),
  });

  return {
    settings: data,
    isLoading,
  };
};
