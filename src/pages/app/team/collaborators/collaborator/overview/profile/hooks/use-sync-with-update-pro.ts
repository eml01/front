import { handleError } from '@/utils';
import { syncWithUpdatePro } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { V4UpdateProUserUpdatePayload } from '../types/profile.types';

export const useSyncWithUpdatePro = (userId: string, onSuccess: () => void, onError?: (err: unknown) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['sync-with-update-pro', userId],
    mutationFn: (payload?: Partial<V4UpdateProUserUpdatePayload>) => syncWithUpdatePro(userId, payload),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-update-pro-user'] });
    },
    onError: err => {
      handleError(err);
      onError?.(err);
    },
  });

  return {
    syncWithUpdatePro: mutate,
    isLoading,
  };
};
