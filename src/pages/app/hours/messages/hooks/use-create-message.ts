import { useMutation } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { useAppState } from '@/hooks/use-app-state';
import { createMessage } from '../api';
import { CreateMessagePayload } from '../types';

export const useCreateMessage = (onSuccess: () => void, onError: (error: any) => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-message', activeDepartmentId],
    mutationFn: (payload: CreateMessagePayload) => createMessage(payload),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-messages'] });
    },
    onError,
  });

  return {
    createMessage: mutate,
    isLoading,
  };
};
