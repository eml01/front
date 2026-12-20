import { useQuery } from '@tanstack/react-query';
import { getTurnover } from '../api/index';
import { V4TurnoverResponse } from '../types';

export const useTurnover = (
  startDate: string,
  endDate: string,
): {
  turnover: V4TurnoverResponse;
  loading: boolean;
} => {
  const { data: turnover, isLoading: loading } = useQuery({
    queryKey: ['get-turnover', startDate, endDate],
    queryFn: () => getTurnover(startDate, endDate),
  });

  return {
    loading,
    turnover: turnover as V4TurnoverResponse,
  };
};
