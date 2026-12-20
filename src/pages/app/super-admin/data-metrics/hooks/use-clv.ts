import { useQuery } from '@tanstack/react-query';
import { getClv } from '../api/index';
import { V4ClvResponse } from '../types';

export const useClv = (
  startDate: string,
  endDate: string,
): {
  clv: V4ClvResponse[];
  loading: boolean;
} => {
  const { data: clv, isLoading: loading } = useQuery({
    queryKey: ['get-clv', startDate, endDate],
    queryFn: () => getClv(startDate, endDate),
  });

  return {
    loading,
    clv: clv as V4ClvResponse[],
  };
};
