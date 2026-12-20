import { useQuery } from '@tanstack/react-query';
import { getComplianceLastScore } from '../api';

/**
 * Fetch the persisted compliance score for (departmentId, sectionId, period).
 * The query re-runs on every date/department/section change so the badge
 * mirrors the currently visible planning scope.
 *
 * sectionId semantics (match backend):
 *   undefined = account has no sections -> no section filter
 *   0         = account has sections but user is at department level
 *   >0        = specific section
 */
export const useComplianceLastScore = (
  departmentId: number | null | undefined,
  startDate: string | null | undefined,
  endDate: string | null | undefined,
  sectionId: number | undefined,
) => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['compliance-last-score', departmentId, sectionId, startDate, endDate],
    queryFn: () =>
      getComplianceLastScore({
        startDate: startDate ?? undefined,
        endDate: endDate ?? undefined,
        sectionId,
      }),
    enabled: !!departmentId && !!startDate && !!endDate,
    staleTime: 60_000,
  });

  return {
    lastScore: data ?? null,
    loading: isLoading,
    refetch,
  };
};
