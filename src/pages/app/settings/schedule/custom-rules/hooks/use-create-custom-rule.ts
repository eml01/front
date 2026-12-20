import { useMutation } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { createCustomRule } from '../api';
import { CreateCustomRulePayload } from '../types';

export const useCreateCustomRule = (onSuccess: () => void, onError: (error: unknown) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-custom-rule'],
    mutationFn: (payload: CreateCustomRulePayload) => createCustomRule(payload),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['custom-rules'] });
    },
    onError,
  });

  return { createCustomRule: mutate, isLoading };
};
