import { handleError } from '@/utils';
import { useMutation } from '@tanstack/react-query';
import { dismissAnomalies } from '../api';
import { IComplianceDismissalItem } from '../types';

export const useDismissAnomalies = () => {
  const { mutateAsync, isLoading } = useMutation<{ dismissed: number }, unknown, IComplianceDismissalItem[]>({
    mutationKey: ['compliance-dismiss'],
    mutationFn: dismissAnomalies,
    onError: (error) => handleError(error),
  });

  return {
    dismiss: mutateAsync,
    loading: isLoading,
  };
};
