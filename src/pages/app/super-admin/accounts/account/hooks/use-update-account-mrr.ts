import { client } from '@/ReactQueryProvider';
import { updateAccountMrr } from '../api/index';
import { useMutation } from '@tanstack/react-query';
import { AccountMrrUpdatePayload } from '../types/index';

export const useUpdateAccountMrr = (accountId: string, onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-account-mrr'],
    mutationFn: (payload: AccountMrrUpdatePayload) => updateAccountMrr(accountId, payload),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-account-mrr'] });
    },
  });

  return {
    updateAccountMrr: mutate,
    isLoading,
  };
};
