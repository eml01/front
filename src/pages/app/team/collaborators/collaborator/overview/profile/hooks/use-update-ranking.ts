import { updateRanking } from '../api';
import { useMutation } from '@tanstack/react-query';

type UserRankingPayload = {
  recordId: string;
  ranking: number;
};

export const useUpdateRanking = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-ranking'],
    mutationFn: ({ recordId, ranking }: UserRankingPayload) => updateRanking(recordId, { ranking }),
    onSuccess,
  });

  return {
    updateRanking: mutate,
    isLoading,
  };
};
