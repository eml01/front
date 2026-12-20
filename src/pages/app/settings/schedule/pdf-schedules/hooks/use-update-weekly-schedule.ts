import { client } from '@/ReactQueryProvider';
import { useAppState } from '@/hooks/use-app-state';
import { useMutation } from '@tanstack/react-query';
import { updateWeeklySchedule } from '../api/index';
import { WeeklySchedulePayload } from '../types/index';

export const useUpdateWeeklySchedule = (
  weeklyScheduleId: string,
  onSuccess: () => void,
  onError: (error: any) => void,
) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-weekly-schedule', activeDepartmentId],
    mutationFn: (payload: WeeklySchedulePayload) => updateWeeklySchedule(weeklyScheduleId, payload),
    onError,
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-weekly-schedules'] });
    },
  });

  return {
    updateWeeklySchedule: mutate,
    isLoading,
  };
};
