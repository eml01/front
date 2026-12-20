import { handleError } from '@/utils';
import { generateHrSheets } from '../api';
import { useMutation } from '@tanstack/react-query';

export const useGenerateHrSheets = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['generate-hr-sheets'],
    mutationFn: (start: string) => generateHrSheets(start),
    onSuccess,
    onError: (error) => handleError(error),
  });

  return {
    generateHrSheets: mutate,
    isLoading,
  };
};
