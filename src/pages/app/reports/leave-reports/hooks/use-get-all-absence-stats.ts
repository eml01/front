import { AllAbsenceStats } from '../types';
import { getAllAbsencesStats } from '../api';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useGetAllAbsenceStats = (start: number | null, end: number | null) => {
  const { activeDepartmentId } = useAppState();
  const { data: allAbsenceStats = {} as AllAbsenceStats, isLoading } = useQuery({
    queryKey: ['all-absence-stats', activeDepartmentId, start, end],
    queryFn: () => getAllAbsencesStats(activeDepartmentId!, start!, end!),
    enabled: start !== null && end !== null && activeDepartmentId !== null,
  });

  return {
    allAbsenceStats: allAbsenceStats as AllAbsenceStats,
    isLoading,
  };
};
