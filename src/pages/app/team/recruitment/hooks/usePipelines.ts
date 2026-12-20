import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import {
  createPipeline,
  createStage,
  deletePipeline,
  deleteStage,
  getPipeline,
  listPipelines,
  reorderStages,
  updatePipeline,
  updateStage,
} from '../api/pipelines';
import { PipelineListParams, PipelineWritePayload, StageWritePayload } from '../types/pipelines';

const KEY = 'recruitment-pipelines';

export const usePipelines = (params: PipelineListParams = {}) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listPipelines(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
  });
};

export const usePipeline = (pipelineId?: string) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, 'detail', pipelineId],
    queryFn: () => getPipeline(activeDepartmentId as string, pipelineId as string),
    enabled: !!activeDepartmentId && !!pipelineId,
  });
};

export const useCreatePipeline = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (payload: PipelineWritePayload) => createPipeline(activeDepartmentId as string, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdatePipeline = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<PipelineWritePayload> }) =>
      updatePipeline(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeletePipeline = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deletePipeline(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCreateStage = (pipelineId?: string) => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (payload: StageWritePayload) => {
      if (!pipelineId) throw new Error('pipelineId is required');
      return createStage(activeDepartmentId as string, pipelineId, payload);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateStage = (_pipelineId?: string) => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<StageWritePayload> }) =>
      updateStage(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteStage = (_pipelineId?: string) => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deleteStage(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useReorderStages = (pipelineId?: string) => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (stageIds: string[]) => {
      if (!pipelineId) throw new Error('pipelineId is required');
      return reorderStages(activeDepartmentId as string, pipelineId, stageIds);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};
