import { useQuery } from '@tanstack/react-query';
import { getCustomers } from '../api/index';
import { V4CustomersResponse } from '../types';

export const useCustomers = (
  startDate: string,
  endDate: string,
): {
  customers: V4CustomersResponse[];
  loading: boolean;
} => {
  const { data: customers, isLoading: loading } = useQuery({
    queryKey: ['get-customers', startDate, endDate],
    queryFn: () => getCustomers(startDate, endDate),
  });

  return {
    loading,
    customers: customers as V4CustomersResponse[],
  };
};
