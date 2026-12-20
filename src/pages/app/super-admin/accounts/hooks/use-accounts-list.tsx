import AppContext from '@/pages/app/context';
import { useQuery } from '@tanstack/react-query';
import { useContext } from 'react';
import { GetAccountsParams, getAccounts } from '../api';

export const useAccountsList = (params: GetAccountsParams, enabled: boolean = true) => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const { data, isFetching: loading } = useQuery({
    queryKey: ['super-admin-accounts', activeDepartmentId, params],
    queryFn: () => getAccounts(params),
    enabled,
  });

  return {
    loading,
    accounts: data?.data ?? [],
    meta: data?.meta,
  };
};
