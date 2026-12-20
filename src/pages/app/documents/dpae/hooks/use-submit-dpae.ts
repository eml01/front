import { submitDpae } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useSubmitDpae = (onSuccess?: () => void, onError?: (error: unknown) => void) => {
  const { activeDepartmentId } = useAppState();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['submit-dpae'],
    mutationFn: (dpaeId: number) => submitDpae(dpaeId, activeDepartmentId!),
    onSuccess: (_, dpaeId) => {
      client.invalidateQueries({ queryKey: ['dpae-detail', String(dpaeId)] });
      client.invalidateQueries({ queryKey: ['dpae-list'] });
      onSuccess?.();
    },
    onError: (error: any, dpaeId) => {
      onError?.(error);
      client.invalidateQueries({ queryKey: ['dpae-detail', String(dpaeId)] });
      client.invalidateQueries({ queryKey: ['dpae-list'] });
    },
  });

  return {
    submitDpae: mutate,
    isLoading,
  };
};
