import { useQuery } from '@tanstack/react-query';
import { getFutureNewMrrAccounts } from '../api/index';
import { V4FutureNewMrrAccountsResponse } from '../types';

export const useFutureNewMrrAccounts = (
  enabled = true,
): {
  futureNewMrrAccounts: V4FutureNewMrrAccountsResponse;
  loading: boolean;
} => {
  const { data: futureNewMrrAccounts, isLoading: loading } = useQuery({
    queryKey: ['get-future-new-mrr-accounts'],
    queryFn: () => getFutureNewMrrAccounts(),
    enabled,
  });

  return {
    loading,
    futureNewMrrAccounts: futureNewMrrAccounts as V4FutureNewMrrAccountsResponse,
  };
};
