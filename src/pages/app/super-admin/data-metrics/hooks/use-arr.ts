import { useQuery } from '@tanstack/react-query';
import { getArr } from '../api/index';
import { V4ArrResponse } from '../types';

export const useArr = (
  startDate: string,
  endDate: string,
): {
  arr: V4ArrResponse[];
  loading: boolean;
} => {
  const { data: arr, isLoading: loading } = useQuery({
    queryKey: ['get-arr', startDate, endDate],
    queryFn: () => getArr(startDate, endDate),
  });

  return {
    loading,
    arr: arr as V4ArrResponse[],
  };
};
