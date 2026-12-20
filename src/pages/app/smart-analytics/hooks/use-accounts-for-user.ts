import { getAccountsForUser } from '../api';
import { V4AccountsForUser } from '../types';
import { useQuery } from '@tanstack/react-query';

export const useAccountsForUser = (): {
  accounts: V4AccountsForUser;
  loading: boolean;
} => {
  const { data: accounts, isLoading: loading } = useQuery({
    queryKey: ['get-accounts-for-user'],
    queryFn: () => getAccountsForUser(),
  });

  return {
    loading,
    accounts: accounts as V4AccountsForUser,
  };
};
