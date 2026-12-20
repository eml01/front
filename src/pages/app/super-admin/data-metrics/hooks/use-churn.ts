import { useQuery } from '@tanstack/react-query';
import { getChurn } from '../api/index';
import { V4ChurnResponse } from '../types';

export const useChurn = (
  startDate: string,
  endDate: string,
): {
  churn: V4ChurnResponse[];
  loading: boolean;
} => {
  const { data: churn, isLoading: loading } = useQuery({
    queryKey: ['get-churn', startDate, endDate],
    queryFn: () => getChurn(startDate, endDate),
  });

  return {
    loading,
    churn: churn as V4ChurnResponse[],
  };
};
