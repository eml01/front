import { client } from '@/ReactQueryProvider';
import { useAppState } from '@/hooks/use-app-state';
import { useMutation } from '@tanstack/react-query';
import { revokeExternalToken } from '../api';
import { handleError } from '@/utils';

export const useRevokeExternalToken = (onSuccess?: () => void, onError?: (error: any) => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['revoke-external-token'],
    mutationFn: (tokenId: string) => revokeExternalToken(tokenId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-external-tokens', activeDepartmentId] });
      onSuccess?.();
    },
    onError: (error) => {
      handleError(error);
      onError?.(error);
    },
  });

  return { revokeToken: mutate, isLoading };
};
