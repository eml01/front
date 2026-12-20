import { useQuery } from '@tanstack/react-query';
import { getMrrForCountries } from '../api/index';
import { V4MrrForCountriesResponse } from '../types';

export const useMrrForCountries = (
  startDate: string,
  endDate: string,
): {
  mrrForCountries: V4MrrForCountriesResponse;
  loading: boolean;
} => {
  const { data: mrrForCountries, isLoading: loading } = useQuery({
    queryKey: ['get-mrr-for-countries', startDate, endDate],
    queryFn: () => getMrrForCountries(startDate, endDate),
  });

  return {
    loading,
    mrrForCountries: mrrForCountries as V4MrrForCountriesResponse,
  };
};
