import recruitmentApi from '@/api/recruitment';
import { toQuery } from './query';
import { CapturePoint, Paginated, Wrapped } from '@/pages/app/team/recruitment/types';
import {
  CapturePointCreatePayload,
  CapturePointListParams,
  CapturePointListResult,
  CapturePointResource,
  CapturePointUpdatePayload,
} from '../types/capturePoints';

const mapCapturePoint = (r: CapturePointResource): CapturePoint => ({
  id: r.id,
  label: r.label,
  jobId: r.jobId,
  jobTitle: r.job?.title ?? '',
  slug: r.slug,
  publicUrl: r.publicUrl,
  isActive: r.isActive,
  createdAt: r.createdAt,
});

export const listCapturePoints = async (
  departmentId: string,
  params: CapturePointListParams = {},
): Promise<CapturePointListResult> => {
  const { response } = await recruitmentApi<Paginated<CapturePointResource>>(
    `${departmentId}/capture-points${toQuery(params)}`,
  );
  return { points: response.data.map(mapCapturePoint), meta: response.meta };
};

export const createCapturePoint = async (
  departmentId: string,
  payload: CapturePointCreatePayload,
): Promise<CapturePoint> => {
  const { response } = await recruitmentApi<Wrapped<CapturePointResource>>(`${departmentId}/capture-points`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapCapturePoint(response.data);
};

export const updateCapturePoint = async (
  departmentId: string,
  id: string,
  payload: CapturePointUpdatePayload,
): Promise<CapturePoint> => {
  const { response } = await recruitmentApi<Wrapped<CapturePointResource>>(`${departmentId}/capture-points/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapCapturePoint(response.data);
};

export const deleteCapturePoint = async (departmentId: string, id: string): Promise<void> => {
  await recruitmentApi<unknown>(`${departmentId}/capture-points/${id}`, { method: 'DELETE' });
};

export const toggleCapturePoint = async (departmentId: string, id: string): Promise<CapturePoint> => {
  const { response } = await recruitmentApi<Wrapped<CapturePointResource>>(
    `${departmentId}/capture-points/${id}/toggle`,
    { method: 'POST' },
  );
  return mapCapturePoint(response.data);
};

export const fetchCapturePointQr = async (departmentId: string, id: string, format: 'svg' | 'png'): Promise<Blob> => {
  const { response } = await recruitmentApi<Blob>(`${departmentId}/capture-points/${id}/qr?format=${format}`, {
    responseType: 'blob',
  });
  return response;
};
