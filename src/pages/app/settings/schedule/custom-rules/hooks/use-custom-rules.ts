import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getCustomRules } from '../api';

export const useCustomRules = (enabled = true) => {
  const { activeDepartmentId } = useAppState();

  const { data: rules = [], isInitialLoading } = useQuery({
    queryKey: ['custom-rules', activeDepartmentId],
    queryFn: getCustomRules,
    enabled,
    retry: false,
  });

  return { rules, loading: isInitialLoading };
};
