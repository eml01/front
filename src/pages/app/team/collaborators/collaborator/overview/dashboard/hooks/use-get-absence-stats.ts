import { AbsenceStats } from '../types';
import { getAbsencesStats } from '../api';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useGetAbsenceStats = (userId: string) => {
  const { activeDepartmentId } = useAppState();
  const { data: absenceStats = {}, isLoading, refetch } = useQuery({
    queryKey: ['absence-stats', userId, activeDepartmentId],
    queryFn: () => getAbsencesStats(userId!),
  });

  return {
    absenceStats: absenceStats as AbsenceStats,
    isLoading,
    refetch,
  };
};
