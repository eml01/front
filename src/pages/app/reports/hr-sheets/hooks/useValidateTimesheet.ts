import { useMutation } from '@tanstack/react-query';
import { handleError } from '@/utils';
import { validateTimesheet } from '../api/timesheets';
import { client } from '@/ReactQueryProvider';
import { TimesheetMutationParams } from '../types';

export const useValidateTimesheet = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['validate-timesheet-v4'],
    mutationFn: ({ recordId, departmentId, month, periodType, week }: TimesheetMutationParams) =>
      validateTimesheet(recordId, { departmentId, month, periodType, week }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['timesheet-detail-v4'] });
      onSuccess();
    },
    onError: (error) => handleError(error),
  });

  return { validateTimesheet: mutate, isLoading };
};
