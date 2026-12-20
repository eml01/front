import { deleteCounter } from '../api';
import { DeleteCounterPayload, V4UserCounters } from '../types';
import { useMutation } from '@tanstack/react-query';

export const useDeleteCounter = (onSuccess: (data: V4UserCounters) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-counter'],
    mutationFn: (payload: DeleteCounterPayload) => deleteCounter(payload.userId, payload.counterId),
    onSuccess,
  });

  return {
    deleteCounter: mutate,
    isLoading,
  };
};
