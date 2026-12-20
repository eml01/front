import { useQuery } from '@tanstack/react-query';
import { getAverageSalePrice } from '../api/index';
import { V4AverageSalePriceResponse } from '../types';

export const useAverageSalesPrice = (
  startDate: string,
  endDate: string,
): {
  averageSalePrice: V4AverageSalePriceResponse;
  loading: boolean;
} => {
  const { data: averageSalePrice, isLoading: loading } = useQuery({
    queryKey: ['get-average-sale-price', startDate, endDate],
    queryFn: () => getAverageSalePrice(startDate, endDate),
  });

  return {
    loading,
    averageSalePrice: averageSalePrice as V4AverageSalePriceResponse,
  };
};
