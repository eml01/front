import { useQuery } from '@tanstack/react-query';
import { getNonRecurring } from '../api/index';
import { V4NonRecurringResponse } from '../types';

export const useNonRecurring = (
  startDate: string,
  endDate: string,
): {
  nonRecurring: V4NonRecurringResponse[];
  loading: boolean;
} => {
  const { data: nonRecurring, isLoading: loading } = useQuery({
    queryKey: ['get-non-recurring', startDate, endDate],
    queryFn: () => getNonRecurring(startDate, endDate),
  });

  return {
    loading,
    nonRecurring: nonRecurring as V4NonRecurringResponse[],
  };
};
