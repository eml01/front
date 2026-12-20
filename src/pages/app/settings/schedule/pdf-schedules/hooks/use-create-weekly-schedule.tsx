import { client } from '@/ReactQueryProvider';
import { useAppState } from '@/hooks/use-app-state';
import { useMutation } from '@tanstack/react-query';
import { createWeeklySchedule } from '../api/index';
import { WeeklySchedulePayload } from '../types/index';

export const useCreateWeeklySchedule = (onSuccess: () => void, onError: (error: any) => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-weekly-schedule', activeDepartmentId],
    mutationFn: (payload: WeeklySchedulePayload) => createWeeklySchedule(payload),
    onError,
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-weekly-schedules'] });
    },
  });

  return {
    createWeeklySchedule: mutate,
    isLoading,
  };
};
