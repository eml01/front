import { CapturePoint, Paginated } from '@/pages/app/team/recruitment/types';

export type CapturePointResource = {
  id: string;
  departmentId: string;
  jobId: string;
  slug: string;
  label: string;
  isActive: boolean;
  publicUrl: string;
  createdAt: string;
  updatedAt: string;
  job?: { id: string; title: string } | null;
};

export type CapturePointListParams = {
  isActive?: boolean;
  perPage?: number;
  page?: number;
};

export type CapturePointListResult = {
  points: CapturePoint[];
  meta: Paginated<CapturePointResource>['meta'];
};

export type CapturePointCreatePayload = {
  jobId: string;
  label: string;
  isActive?: boolean;
};

export type CapturePointUpdatePayload = {
  label?: string;
  isActive?: boolean;
};
