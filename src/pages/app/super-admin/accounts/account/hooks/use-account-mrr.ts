import { getAccountMrr } from '../api';
import { AccountMrrResponse } from '../types';
import { useQuery } from '@tanstack/react-query';

export const useAccountMrr = (accountId: string): {
  accountMrr: AccountMrrResponse[];
  loading: boolean;
} => {
  const { data: accountMrr, isLoading: loading } = useQuery({
    queryKey: ['get-account-mrr', accountId],
    queryFn: () => getAccountMrr(accountId),
  });

  return {
    loading,
    accountMrr: accountMrr as AccountMrrResponse[],
  };
};
