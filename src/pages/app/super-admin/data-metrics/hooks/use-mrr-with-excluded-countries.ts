import { useQuery } from '@tanstack/react-query';
import { getMrrWithExcludedCountries } from '../api/index';
import { V4MrrWithExcludedCountriesResponse } from '../types';

export const useMrrWithExcludedCountries = (
  startDate: string,
  endDate: string,
): {
  mrrWithExcludedCountries: V4MrrWithExcludedCountriesResponse;
  loading: boolean;
} => {
  const { data: mrrWithExcludedCountries, isLoading: loading } = useQuery({
    queryKey: ['get-mrr-with-excluded-countries', startDate, endDate],
    queryFn: () => getMrrWithExcludedCountries(startDate, endDate),
  });

  return {
    loading,
    mrrWithExcludedCountries: mrrWithExcludedCountries as V4MrrWithExcludedCountriesResponse,
  };
};
