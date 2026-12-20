import { createUnavailability } from '../api';
import { useMutation } from '@tanstack/react-query';
import { CreateUnavailabilityPayload } from '../types';

export const useUnavailabilityCreate = (userId: string, onSuccess: () => void, onError: (error: any) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-unavailability'],
    mutationFn: (payload: CreateUnavailabilityPayload) => createUnavailability(userId, payload),
    onError,
    onSuccess,
  });

  return {
    createUnavailability: mutate,
    isLoading,
  };
};
