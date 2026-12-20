import { handleError } from '@/utils';
import { useMutation } from '@tanstack/react-query';
import { fixLegalPause } from '../api';

export const useFixLegalPause = () => {
  const { mutateAsync, isLoading } = useMutation<{ created: boolean; added_minutes?: number }, unknown, number>({
    mutationKey: ['compliance-fix-legal-pause'],
    mutationFn: fixLegalPause,
    onError: (error) => handleError(error),
  });

  return {
    fix: mutateAsync,
    loading: isLoading,
  };
};
