import { StageType } from '@/pages/app/team/recruitment/types';

export type PipelineStageResource = {
  id: string;
  pipelineId: string;
  name: string;
  order: number;
  color: string;
  isDefault: boolean;
  requiresScorecard: boolean;
  type?: StageType | null;
  isHired?: boolean | null;
  isRejected?: boolean | null;
};

export type PipelineResource = {
  id: string;
  departmentId: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
  stages?: PipelineStageResource[];
};

export type PipelineListParams = {
  isActive?: boolean;
  isDefault?: boolean;
  perPage?: number;
  page?: number;
};

export type PipelineWritePayload = {
  name: string;
  isDefault?: boolean;
  isActive?: boolean;
};

export type StageWritePayload = {
  name: string;
  order: number;
  color?: string;
  isDefault?: boolean;
  requiresScorecard?: boolean;
  type?: StageType;
};
