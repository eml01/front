import { IndicatorStats } from '../types';
import { getIndicatorStats } from '../api';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useGetIndicatorStats = (userId: string) => {
  const { activeDepartmentId } = useAppState();
  const { data: indicatorStats = {}, isLoading, refetch } = useQuery({
    queryKey: ['indicator-stats', userId, activeDepartmentId],
    queryFn: () => getIndicatorStats(userId!),
  });

  return {
    indicatorStats: indicatorStats as IndicatorStats,
    isLoading,
    refetch,
  };
};
