import { updateDpaeManual } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';

import type { UpdateDpaeManualPayload } from '../type';

export const useUpdateDpaeManual = (
  dpaeId: number,
  onSuccess?: (updatedDpaeId: number) => void,
  onError?: (error: unknown) => void
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-dpae-manual'],
    mutationFn: (payload: UpdateDpaeManualPayload) =>
      updateDpaeManual(dpaeId, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['dpae-detail', String(dpaeId)] });
      client.invalidateQueries({ queryKey: ['dpae-list'] });
      onSuccess?.(dpaeId);
    },
    onError,
  });

  return {
    updateDpaeManual: mutate,
    isLoading,
  };
};
