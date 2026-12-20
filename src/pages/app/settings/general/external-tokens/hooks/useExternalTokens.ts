import { useAppState } from '@/hooks/use-app-state';
import { useQuery } from '@tanstack/react-query';
import { getExternalTokens } from '../api';
import { ExternalToken } from '../types';

export const useExternalTokens = (): {
  tokens?: ExternalToken[];
  loading: boolean;
} => {
  const { activeDepartmentId } = useAppState();
  const { data: tokens, isLoading: loading } = useQuery({
    queryKey: ['get-external-tokens', activeDepartmentId],
    queryFn: () => getExternalTokens(),
    enabled: !!activeDepartmentId,
  });

  return { tokens, loading };
};
