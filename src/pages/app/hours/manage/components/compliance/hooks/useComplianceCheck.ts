import { handleError } from '@/utils';
import { useMutation } from '@tanstack/react-query';
import { runComplianceCheck } from '../api';
import { IComplianceCheckParams, IComplianceReport } from '../types';

export const useComplianceCheck = () => {
  const { mutateAsync, data, isLoading, reset } = useMutation<IComplianceReport, unknown, IComplianceCheckParams>({
    mutationKey: ['compliance-check'],
    mutationFn: runComplianceCheck,
    onError: (error) => handleError(error),
  });

  return {
    runCheck: mutateAsync,
    report: data ?? null,
    loading: isLoading,
    reset,
  };
};
