import { resubmitDpae } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useResubmitDpae = (onSuccess?: () => void, onError?: (error: unknown) => void) => {
  const { activeDepartmentId } = useAppState();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['resubmit-dpae'],
    mutationFn: (dpaeId: number) => resubmitDpae(dpaeId, activeDepartmentId!),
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
    resubmitDpae: mutate,
    isLoading,
  };
};
