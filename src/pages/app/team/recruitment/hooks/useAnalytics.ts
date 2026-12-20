import { useAppState } from '@/hooks/use-app-state';
import { useQuery } from '@tanstack/react-query';
import { listJobAnalytics } from '../api/analytics';
import { AnalyticsParams } from '../types/analytics';

const KEY = 'recruitment-analytics';

export const useJobAnalytics = (params: AnalyticsParams = {}) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listJobAnalytics(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });
};
