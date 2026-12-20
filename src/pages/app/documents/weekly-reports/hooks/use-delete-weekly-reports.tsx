import { deleteWeeklyReports } from '../api';
import { useMutation } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useDeleteWeeklyReports = () => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-weekly-reports', activeDepartmentId],
    mutationFn: (reportIds: string[]) => deleteWeeklyReports(reportIds),
  });

  return {
    deleteWeeklyReports: mutate,
    isLoading,
  };
};
