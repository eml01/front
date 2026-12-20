import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getPendingRegistrations } from '../api';
import { GetPendingRegistrationsParams } from '../types';

type Options = GetPendingRegistrationsParams & {
  enabled?: boolean;
};

export const usePendingRegistrations = (options: Options = {}) => {
  const { type, recordId, page = 1, enabled = true } = options;
  const { activeDepartmentId } = useAppState();

  const { data, isLoading: loading } = useQuery({
    queryKey: ['pending-registrations', activeDepartmentId, type, recordId, page],
    queryFn: () => getPendingRegistrations({ type, recordId, page }),
    enabled,
    keepPreviousData: true,
  });

  return {
    registrations: data?.data || [],
    loading,
    total: data?.meta?.total || 0,
    perPage: data?.meta?.per_page || 25,
  };
};
