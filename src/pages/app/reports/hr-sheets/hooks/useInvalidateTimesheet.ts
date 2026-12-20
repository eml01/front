import { useMutation } from '@tanstack/react-query';
import { handleError } from '@/utils';
import { invalidateTimesheet } from '../api/timesheets';
import { client } from '@/ReactQueryProvider';
import { TimesheetMutationParams } from '../types';

export const useInvalidateTimesheet = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['invalidate-timesheet-v4'],
    mutationFn: ({ recordId, departmentId, month, periodType, week }: TimesheetMutationParams) =>
      invalidateTimesheet(recordId, { departmentId, month, periodType, week }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['timesheet-detail-v4'] });
      onSuccess();
    },
    onError: (error) => handleError(error),
  });

  return { invalidateTimesheet: mutate, isLoading };
};
