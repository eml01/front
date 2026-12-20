import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getAcertaOptions } from '../api';

export const useAcertaOptions = (enabled = true) => {
  const { activeDepartmentId } = useAppState();
  const { data, isLoading } = useQuery({
    queryKey: ['get-acerta-options', activeDepartmentId],
    queryFn: () => getAcertaOptions(),
    enabled,
  });

  return {
    jointCommittees: data?.jointCommittees ?? [],
    employmentTypes: data?.employmentTypes ?? [],
    isLoading,
  };
};
