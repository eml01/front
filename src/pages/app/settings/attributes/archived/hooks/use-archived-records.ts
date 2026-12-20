import { useAppState } from '@/hooks/use-app-state';
import { useQuery } from '@tanstack/react-query';
import { getArchivedRecords } from '../api';

export const ARCHIVED_RECORDS_QUERY_KEY = 'archived-records';

export const useArchivedRecords = (resourceId: string | null, page = 1, perPage = 15, search?: string) => {
  const { activeDepartmentId } = useAppState();

  const { data, isLoading } = useQuery({
    queryKey: [ARCHIVED_RECORDS_QUERY_KEY, activeDepartmentId, resourceId, page, perPage, search],
    queryFn: () => getArchivedRecords(resourceId!, page, perPage, search),
    enabled: !!activeDepartmentId && !!resourceId,
    keepPreviousData: true,
  });

  return {
    archivedRecords: data?.data ?? [],
    meta: data?.meta,
    isLoading,
  };
};
