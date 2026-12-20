import { handleError } from '@/utils';
import { useMutation } from '@tanstack/react-query';
import { patchClocking } from '../api';

interface Vars {
  id: number;
  start?: number;
  end?: number;
  pauses?: { start: number; end?: number }[];
  modifyComment?: string;
}

export const usePatchClocking = () => {
  const { mutateAsync, isLoading } = useMutation<unknown, unknown, Vars>({
    mutationKey: ['compliance-patch-clocking'],
    mutationFn: ({ id, start, end, pauses, modifyComment }) =>
      patchClocking(id, { start, end, pauses, modifyComment }),
    onError: (error) => handleError(error),
  });

  return {
    patch: mutateAsync,
    loading: isLoading,
  };
};
