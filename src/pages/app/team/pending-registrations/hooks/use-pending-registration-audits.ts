import { useInfiniteQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getRegistrationAudits } from '../api';
import { RegistrationAuditFilters, V4PendingRegistrationAudit } from '../types';

export const usePendingRegistrationAudits = (hash?: string, filters: RegistrationAuditFilters = {}) => {
  const { activeDepartmentId } = useAppState();

  const { data, isLoading: loading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['pending-registration-audits', activeDepartmentId, hash, filters],
    queryFn: ({ pageParam = 1 }) => getRegistrationAudits(hash as string, { ...filters, page: pageParam }),
    getNextPageParam: (lastPage) =>
      lastPage.meta && lastPage.meta.current_page < lastPage.meta.last_page
        ? lastPage.meta.current_page + 1
        : undefined,
    enabled: !!hash,
  });

  const audits = (data?.pages || []).reduce(
    (result, page) => result.concat(page.data),
    [] as V4PendingRegistrationAudit[],
  );

  return {
    audits,
    loading,
    loadMore: fetchNextPage,
    hasMore: !!hasNextPage,
    loadingMore: isFetchingNextPage,
  };
};
