import recruitmentApi from '@/api/recruitment';
import { toQuery } from './query';
import { Paginated, Pipeline, PipelineStage, Wrapped } from '@/pages/app/team/recruitment/types';
import {
  PipelineListParams,
  PipelineResource,
  PipelineStageResource,
  PipelineWritePayload,
  StageWritePayload,
} from '../types/pipelines';

const mapStage = (s: PipelineStageResource): PipelineStage => ({
  id: s.id,
  pipelineId: s.pipelineId,
  name: s.name,
  color: s.color,
  order: s.order,
  isDefault: s.isDefault,
  requiresScorecard: s.requiresScorecard,
  type: s.type ?? 'none',
  isHired: s.isHired ?? s.type === 'hired',
  isRejected: s.isRejected ?? s.type === 'rejected',
});

const mapPipeline = (p: PipelineResource): Pipeline => ({
  id: p.id,
  name: p.name,
  isDefault: p.isDefault,
  isActive: p.isActive,
  stages: (p.stages ?? []).map(mapStage).sort((a, b) => a.order - b.order),
});

export const listPipelines = async (departmentId: string, params: PipelineListParams = {}): Promise<Pipeline[]> => {
  const { response } = await recruitmentApi<Paginated<PipelineResource>>(`${departmentId}/pipelines${toQuery(params)}`);
  return response.data.map(mapPipeline);
};

export const getPipeline = async (departmentId: string, pipelineId: string): Promise<Pipeline> => {
  const { response } = await recruitmentApi<Wrapped<PipelineResource>>(`${departmentId}/pipelines/${pipelineId}`);
  return mapPipeline(response.data);
};

export const createPipeline = async (departmentId: string, payload: PipelineWritePayload): Promise<Pipeline> => {
  const { response } = await recruitmentApi<Wrapped<PipelineResource>>(`${departmentId}/pipelines`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapPipeline(response.data);
};

export const updatePipeline = async (
  departmentId: string,
  pipelineId: string,
  payload: Partial<PipelineWritePayload>,
): Promise<Pipeline> => {
  const { response } = await recruitmentApi<Wrapped<PipelineResource>>(`${departmentId}/pipelines/${pipelineId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapPipeline(response.data);
};

export const deletePipeline = async (departmentId: string, pipelineId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/pipelines/${pipelineId}`, { method: 'DELETE' });
};

export const createStage = async (
  departmentId: string,
  pipelineId: string,
  payload: StageWritePayload,
): Promise<PipelineStage> => {
  const { response } = await recruitmentApi<Wrapped<PipelineStageResource>>(
    `${departmentId}/pipelines/${pipelineId}/stages`,
    { method: 'POST', body: JSON.stringify(payload) },
  );
  return mapStage(response.data);
};

export const updateStage = async (
  departmentId: string,
  stageId: string,
  payload: Partial<StageWritePayload>,
): Promise<PipelineStage> => {
  const { response } = await recruitmentApi<Wrapped<PipelineStageResource>>(`${departmentId}/stages/${stageId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapStage(response.data);
};

export const deleteStage = async (departmentId: string, stageId: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/stages/${stageId}`, { method: 'DELETE' });
};

export const reorderStages = async (
  departmentId: string,
  pipelineId: string,
  stageIds: string[],
): Promise<PipelineStage[]> => {
  const { response } = await recruitmentApi<Wrapped<PipelineStageResource[]>>(
    `${departmentId}/pipelines/${pipelineId}/stages/reorder`,
    { method: 'POST', body: JSON.stringify({ stageIds }) },
  );
  return response.data.map(mapStage);
};
