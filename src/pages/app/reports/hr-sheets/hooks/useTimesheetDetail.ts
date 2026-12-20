import { useQuery } from '@tanstack/react-query';
import { getTimesheetDetail } from '../api/timesheets';
import { UseTimesheetDetailParams } from '../types';

export const useTimesheetDetail = ({
  profileRecordId,
  month,
  periodType,
  week,
  viewMode,
  engine,
}: UseTimesheetDetailParams) => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['timesheet-detail-v4', profileRecordId, month, periodType, week, viewMode, engine],
    queryFn: () =>
      getTimesheetDetail(profileRecordId!, {
        month,
        periodType,
        week,
        viewMode,
        engine,
      }),
    enabled: !!profileRecordId && !!month,
  });

  return { sheet: data ?? null, loading: isLoading, refetch };
};
