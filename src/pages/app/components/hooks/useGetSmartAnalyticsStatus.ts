import { getSmartAnalyticsStatus } from '../api';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useGetSmartAnalyticsStatus = (accountId?: string) => {
  const { activeDepartment } = useAppState();
  const { data: smartAnalyticsStatus, isLoading } = useQuery({
    queryKey: ['get-smart-analytics-status', accountId || activeDepartment?.accountId],
    queryFn: () => getSmartAnalyticsStatus(accountId || activeDepartment?.accountId!),
  });

  return {
    smartAnalyticsStatus,
    isLoading,
  };
};
