import { createDpaeManual } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';

import type { CreateDpaeManualPayload } from '../type';

export const useCreateDpaeManual = (
  onSuccess?: (newDpaeId: number) => void,
  onError?: (error: unknown) => void
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-dpae-manual'],
    mutationFn: (payload: CreateDpaeManualPayload) => createDpaeManual(payload),
    onSuccess: (data) => {
      client.invalidateQueries({ queryKey: ['dpae-list'] });
      onSuccess?.(data?.dpae?.id);
    },
    onError,
  });

  return {
    createDpaeManual: mutate,
    isLoading,
  };
};
