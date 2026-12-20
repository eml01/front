import { revalidateDpae } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

type RevalidateResponse = Awaited<ReturnType<typeof revalidateDpae>>;

export const useRevalidateDpae = (
  onSuccess?: (response: RevalidateResponse) => void,
  onError?: (error: unknown) => void
) => {
  const { activeDepartmentId } = useAppState();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['revalidate-dpae'],
    mutationFn: (dpaeId: number) => revalidateDpae(dpaeId, activeDepartmentId!),
    onSuccess: (response, dpaeId) => {
      client.invalidateQueries({ queryKey: ['dpae-detail', String(dpaeId)] });
      client.invalidateQueries({ queryKey: ['dpae-list'] });
      onSuccess?.(response);
    },
    onError: (error: unknown, dpaeId) => {
      onError?.(error);
      client.invalidateQueries({ queryKey: ['dpae-detail', String(dpaeId)] });
      client.invalidateQueries({ queryKey: ['dpae-list'] });
    },
  });

  return {
    revalidateDpae: mutate,
    isLoading,
  };
};
