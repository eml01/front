import { handleError } from '@/utils';
import { syncUpdatePro } from '../api';
import { useMutation } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useSyncUpdatePro = (onSuccess: () => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['sync-update-pro', activeDepartmentId],
    mutationFn: () => syncUpdatePro(),
    onSuccess,
    onError: (error) => handleError(error),
  });

  return {
    updateProSync: mutate,
    isLoading,
  };
};
