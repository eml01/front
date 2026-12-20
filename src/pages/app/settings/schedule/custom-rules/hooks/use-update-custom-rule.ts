import { useMutation } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { updateCustomRule } from '../api';
import { UpdateCustomRulePayload } from '../types';

type UpdateCustomRuleType = {
  ruleId: string;
  payload: UpdateCustomRulePayload;
};

export const useUpdateCustomRule = (onSuccess: () => void, onError: (error: unknown) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-custom-rule'],
    mutationFn: ({ ruleId, payload }: UpdateCustomRuleType) => updateCustomRule(ruleId, payload),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['custom-rules'] });
    },
    onError,
  });

  return { updateCustomRule: mutate, isLoading };
};
