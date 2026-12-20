import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getCustomRulesVocabulary } from '../api';

export const useCustomRulesVocabulary = (enabled = true) => {
  const { activeDepartmentId } = useAppState();

  const { data, isInitialLoading, refetch } = useQuery({
    queryKey: ['custom-rules-vocabulary', activeDepartmentId],
    queryFn: getCustomRulesVocabulary,
    enabled,
    retry: false,
    staleTime: Infinity,
    cacheTime: Infinity,
  });

  return {
    vocabulary: data,
    isLoading: isInitialLoading,
    refetch,
  };
};
