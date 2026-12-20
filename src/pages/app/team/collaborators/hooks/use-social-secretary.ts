import { getSocialSecretary } from '../api';
import { useAppState } from '@/hooks/use-app-state';
import { useQuery } from '@tanstack/react-query';

export const useSocialSecretary = () => {
  const { activeDepartmentId } = useAppState();

  const { data: hrPartner = null, isLoading } = useQuery({
    queryKey: ['social-secretary', activeDepartmentId],
    queryFn: getSocialSecretary,
    enabled: !!activeDepartmentId,
  });

  return {
    hrPartner,
    isLoading,
  };
};
