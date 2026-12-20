import { useMutation } from '@tanstack/react-query';
import { handleError } from '@/utils';
import { massValidateTimesheets } from '../api/timesheets';
import { TimesheetMassValidatePayload } from '../types';

export const useMassValidateTimesheets = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['mass-validate-timesheets-v4'],
    mutationFn: (payload: TimesheetMassValidatePayload) => massValidateTimesheets(payload),
    onSuccess,
    onError: (error) => handleError(error),
  });

  return { massValidateTimesheets: mutate, isLoading };
};
