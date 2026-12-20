import { deleteDpae } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';

export const useDeleteDpae = (onSuccess?: () => void, onError?: (error: unknown) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-dpae'],
    mutationFn: (dpaeId: string) => deleteDpae(dpaeId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['dpae-list'] });
      onSuccess?.();
    },
    onError,
  });

  return {
    deleteDpae: mutate,
    isLoading,
  };
};
