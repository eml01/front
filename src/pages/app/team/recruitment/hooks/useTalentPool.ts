import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { addToTalentPool, attachToJob, listTalentPool, removeFromTalentPool } from '../api/talentPool';
import { TalentPoolListParams } from '../types/talentPool';

const KEY = 'recruitment-talent-pool';

export const useTalentPool = (params: TalentPoolListParams) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listTalentPool(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });
};

export const useAddToTalentPool = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ candidateId, notes }: { candidateId: string; notes?: string }) =>
      addToTalentPool(activeDepartmentId as string, candidateId, notes),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useRemoveFromTalentPool = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (candidateId: string) => removeFromTalentPool(activeDepartmentId as string, candidateId),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useAttachTalentPool = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ candidateId, jobId, notes }: { candidateId: string; jobId: string; notes?: string }) =>
      attachToJob(activeDepartmentId as string, candidateId, jobId, notes),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};
