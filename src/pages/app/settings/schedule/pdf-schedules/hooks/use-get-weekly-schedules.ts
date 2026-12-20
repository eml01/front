import { useQuery } from '@tanstack/react-query';
import { getWeeklySchedules } from '../api/index';
import { useAppState } from '@/hooks/use-app-state';
import { WeeklySchedulesPaginatedResponse } from '../types/index';

export const useGetWeeklySchedules = (page: number = 1): {
  data: WeeklySchedulesPaginatedResponse | undefined;
  loading: boolean;
} => {
  const { activeDepartmentId } = useAppState();
  const { data, isLoading: loading } = useQuery({
    queryKey: ['get-weekly-schedules', activeDepartmentId, page],
    queryFn: () => getWeeklySchedules(page),
  });

  return {
    data,
    loading,
  };
};
