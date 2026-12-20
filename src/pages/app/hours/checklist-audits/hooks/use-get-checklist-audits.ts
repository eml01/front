import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { getChecklistAudits } from '../api';
import { ChecklistAuditsResponse, GetChecklistAuditsParams } from '../types';

export const useGetChecklistAudits = (params?: GetChecklistAuditsParams): {
  audits: ChecklistAuditsResponse;
  loading: boolean;
} => {
  const { activeDepartmentId } = useAppState();
  const { data: audits, isLoading: loading } = useQuery({
    queryKey: ['get-checklist-audits', activeDepartmentId, params?.page, params?.perPage, params?.status, params?.from, params?.to, params?.recordId],
    queryFn: () => getChecklistAudits(params),
  });

  return {
    loading,
    audits: audits as ChecklistAuditsResponse,
  };
};
