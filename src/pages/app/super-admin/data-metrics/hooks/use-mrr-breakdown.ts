import { useQuery } from '@tanstack/react-query';
import { getMrrBreakdown } from '../api/index';
import { V4MrrBreakdownResponse } from '../types';

export const useMrrBreakdown = (
  startDate: string,
  endDate: string,
): {
  mrrBreakdown: V4MrrBreakdownResponse;
  loading: boolean;
} => {
  const { data: mrrBreakdown, isLoading: loading } = useQuery({
    queryKey: ['get-mrrBreakdown', startDate, endDate],
    queryFn: () => getMrrBreakdown(startDate, endDate),
  });

  return {
    loading,
    mrrBreakdown: mrrBreakdown as V4MrrBreakdownResponse,
  };
};
