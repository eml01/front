import { useQuery } from '@tanstack/react-query';
import { getMrr } from '../api/index';
import { V4MrrResponse } from '../types';

export const useMrr = (
  startDate: string,
  endDate: string,
): {
  mrr: V4MrrResponse;
  loading: boolean;
} => {
  const { data: mrr, isLoading: loading } = useQuery({
    queryKey: ['get-mrr', startDate, endDate],
    queryFn: () => getMrr(startDate, endDate),
  });

  return {
    loading,
    mrr: mrr as V4MrrResponse,
  };
};
