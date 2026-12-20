import { handleError } from '@/utils';
import { useMutation } from '@tanstack/react-query';
import { cancelDimona } from '../api';

export const useCancelDimona = () => {
  const { mutateAsync, isLoading } = useMutation<unknown, unknown, number>({
    mutationKey: ['compliance-cancel-dimona'],
    mutationFn: cancelDimona,
    onError: (error) => handleError(error),
  });

  return {
    cancel: mutateAsync,
    loading: isLoading,
  };
};
