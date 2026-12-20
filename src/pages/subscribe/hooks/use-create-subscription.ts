import { useMutation } from '@tanstack/react-query';
import { createSubscription } from '../api';
import { CreateSubscriptionPayload } from '../types';

export const useCreateSubscription = (onComplete?: () => void, onError?: (error: any) => void) => {
  const { mutate, isLoading: isSaving } = useMutation({
    mutationKey: ['create-subscription'],
    mutationFn: (payload: CreateSubscriptionPayload) => createSubscription(payload),
    onSuccess: () => onComplete?.(),
    onError: (error) => onError?.(error),
  });

  return { createSubscription: mutate, isSaving };
};
