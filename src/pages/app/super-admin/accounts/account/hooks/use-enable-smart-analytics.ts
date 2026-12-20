import { enableSmartAnalytics } from '../api/index';
import { useMutation } from '@tanstack/react-query';

export const useEnableSmartAnalytics = (accountId: string, onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['enable-smart-analytics', accountId],
    mutationFn: () => enableSmartAnalytics(accountId),
    onSuccess,
  });

  return {
    enableSmartAnalytics: mutate,
    isLoading,
  };
};
