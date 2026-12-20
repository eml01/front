import { useMutation } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { useAppState } from '@/hooks/use-app-state';
import { deleteMessage } from '../api';

export const useDeleteMessage = (onSuccess: () => void, onError: (error: any) => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-message', activeDepartmentId],
    mutationFn: (messageId: string) => deleteMessage(messageId),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-messages'] });
    },
    onError,
  });

  return {
    deleteMessage: mutate,
    isLoading,
  };
};
