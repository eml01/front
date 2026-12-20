import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import {
  createCriterion,
  deleteCriterion,
  listScorecardCriteria,
  reorderCriteria,
  updateCriterion,
} from '../api/scorecardCriteria';
import { CriterionWritePayload } from '../types/scorecardCriteria';

const KEY = 'recruitment-scorecard-criteria';

export const useScorecardCriteria = () => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId],
    queryFn: () => listScorecardCriteria(activeDepartmentId as string),
    enabled: !!activeDepartmentId,
  });
};

export const useCreateCriterion = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (p: CriterionWritePayload) => createCriterion(activeDepartmentId as string, p),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateCriterion = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CriterionWritePayload }) =>
      updateCriterion(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteCriterion = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deleteCriterion(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useReorderCriteria = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (ids: string[]) => reorderCriteria(activeDepartmentId as string, ids),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};
