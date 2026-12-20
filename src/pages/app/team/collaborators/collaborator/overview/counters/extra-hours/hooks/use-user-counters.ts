import { useQuery } from '@tanstack/react-query';
import { getUserCounters } from '../api';
import { V4UserCounters } from '../types';

export const useUserCounters = (userId: string) => {
  const { data: counters = {}, isLoading: loading, refetch } = useQuery({
    queryKey: ['get-user-counters', userId],
    queryFn: () => getUserCounters(userId),
  });

  return {
    counters: counters as V4UserCounters,
    loading,
    refetch,
  };
};

