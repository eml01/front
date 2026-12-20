import { useAppState } from '@/hooks/use-app-state';
import { useQuery } from '@tanstack/react-query';
import { listCandidates } from '../api/candidates';

const KEY = 'recruitment-candidates';

export const useCandidateSearch = (search: string, enabled = true) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, 'search', search],
    queryFn: () => listCandidates(activeDepartmentId as string, { search }),
    enabled: !!activeDepartmentId && enabled,
    keepPreviousData: true,
  });
};
