import { updateCounter } from '../api';
import { UpdateCounterPayload, V4UserCounters } from '../types';
import { useMutation } from '@tanstack/react-query';

export const useUpdateCounter = (userId: string, onSuccess: (data: V4UserCounters) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-counter'],
    mutationFn: (payload: UpdateCounterPayload) => updateCounter(userId, payload),
    onSuccess,
  });

  return {
    updateCounter: mutate,
    isLoading,
  };
};
