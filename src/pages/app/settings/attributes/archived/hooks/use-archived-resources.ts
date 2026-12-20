import { useAppState } from '@/hooks/use-app-state';
import { useQuery } from '@tanstack/react-query';
import { getArchivedResources } from '../api';

export const ARCHIVED_RESOURCES_QUERY_KEY = 'archived-resources';

export const useArchivedResources = (page = 1, perPage = 15, search?: string) => {
  const { activeDepartmentId } = useAppState();

  const { data, isLoading } = useQuery({
    queryKey: [ARCHIVED_RESOURCES_QUERY_KEY, activeDepartmentId, page, perPage, search],
    queryFn: () => getArchivedResources(page, perPage, search),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });

  return {
    archivedResources: data?.data ?? [],
    meta: data?.meta,
    isLoading,
  };
};
