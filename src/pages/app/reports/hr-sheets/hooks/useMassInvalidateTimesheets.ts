import { useMutation } from '@tanstack/react-query';
import { handleError } from '@/utils';
import { massInvalidateTimesheets } from '../api/timesheets';
import { TimesheetMassValidatePayload } from '../types';

export const useMassInvalidateTimesheets = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['mass-invalidate-timesheets-v4'],
    mutationFn: (payload: TimesheetMassValidatePayload) => massInvalidateTimesheets(payload),
    onSuccess,
    onError: (error) => handleError(error),
  });

  return { massInvalidateTimesheets: mutate, isLoading };
};
