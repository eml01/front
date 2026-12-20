import { useQuery } from '@tanstack/react-query';
import { getNewBusinessMrr } from '../api/index';
import { V4NewBusinessMrrResponse } from '../types';

export const useNewBusinessMrr = (
  startDate: string,
  endDate: string,
): {
  newBusinessMrr: V4NewBusinessMrrResponse[];
  loading: boolean;
} => {
  const { data: newBusinessMrr, isLoading: loading } = useQuery({
    queryKey: ['get-new-business-mrr', startDate, endDate],
    queryFn: () => getNewBusinessMrr(startDate, endDate),
  });

  return {
    loading,
    newBusinessMrr: newBusinessMrr as V4NewBusinessMrrResponse[],
  };
};
