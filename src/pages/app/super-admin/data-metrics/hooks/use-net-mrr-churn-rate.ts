import { useQuery } from '@tanstack/react-query';
import { getNetMrrChurnRate } from '../api/index';
import { V4NetMrrChurnRateResponse } from '../types';

export const useNetMrrChurnRate = (
  startDate: string,
  endDate: string,
): {
  netMrrChurnRate: V4NetMrrChurnRateResponse[];
  loading: boolean;
} => {
  const { data: netMrrChurnRate, isLoading: loading } = useQuery({
    queryKey: ['get-net-mrr-churn-rate', startDate, endDate],
    queryFn: () => getNetMrrChurnRate(startDate, endDate),
  });

  return {
    loading,
    netMrrChurnRate: netMrrChurnRate as V4NetMrrChurnRateResponse[],
  };
};
