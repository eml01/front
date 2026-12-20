import { useMutation } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { deleteCustomRule } from '../api';

export const useDeleteCustomRule = (onSuccess: () => void, onError: (error: unknown) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-custom-rule'],
    mutationFn: (ruleId: string) => deleteCustomRule(ruleId),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['custom-rules'] });
    },
    onError,
  });

  return { deleteCustomRule: mutate, isLoading };
};
