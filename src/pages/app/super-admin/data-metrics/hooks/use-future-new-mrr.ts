import { useQuery } from '@tanstack/react-query';
import { getFutureNewMrr } from '../api/index';
import { V4FutureNewMrrResponse } from '../types';

export const useFutureNewMrr = (): {
  futureNewMrr: V4FutureNewMrrResponse;
  loading: boolean;
} => {
  const { data: futureNewMrr, isLoading: loading } = useQuery({
    queryKey: ['get-future-new-mrr'],
    queryFn: () => getFutureNewMrr(),
  });

  return {
    loading,
    futureNewMrr: futureNewMrr as V4FutureNewMrrResponse,
  };
};
