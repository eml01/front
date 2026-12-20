import { client } from '@/ReactQueryProvider';
import { deleteWeeklySchedule } from '../api';
import { useMutation } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useDeleteWeeklySchedule = () => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-weekly-schedule', activeDepartmentId],
    mutationFn: (weeklyScheduleId: string) => deleteWeeklySchedule(weeklyScheduleId),
    onSuccess: () => client.invalidateQueries({ queryKey: ['get-weekly-schedules'] }),
  });

  return {
    deleteWeeklySchedule: mutate,
    isLoading,
  };
};
