import { useQuery } from '@tanstack/react-query';
import { getArpa } from '../api/index';
import { V4ArpaResponse } from '../types';

export const useArpa = (
  startDate: string,
  endDate: string,
): {
  arpa: V4ArpaResponse;
  loading: boolean;
} => {
  const { data: arpa, isLoading: loading } = useQuery({
    queryKey: ['get-arpa', startDate, endDate],
    queryFn: () => getArpa(startDate, endDate),
  });

  return {
    loading,
    arpa: arpa as V4ArpaResponse,
  };
};
