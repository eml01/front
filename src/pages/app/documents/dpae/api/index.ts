import apiV3 from '@/api/v3';
import type {
  CreateDpaeManualPayload,
  DpaeType,
  GetDpaeDetailResponse,
  GetDpaeListParams,
  GetDpaeListResponse,
  UpdateDpaeManualPayload,
} from '../type';

const buildQueryString = (params?: Record<string, string | undefined>): string => {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      search.append(key, value);
    }
  });
  const str = search.toString();
  return str ? `?${str}` : '';
};

export const getDpaeList = async (params?: GetDpaeListParams): Promise<GetDpaeListResponse> => {
  const { response } = await apiV3<GetDpaeListResponse>(`v3/dpae${buildQueryString(params)}`);
  return response;
};

export type DpaeSettings = {
  siret?: string | null;
  ape_code?: string | null;
  urssaf_code?: string | null;
  health_service_code?: string | null;
  urssaf_enabled?: boolean;
  dpae_automatic?: boolean;
};

export const getDpaeSettings = async (): Promise<DpaeSettings> => {
  const { response } = await apiV3<{ success: boolean; dpae_settings: DpaeSettings }>('v3/dpae/settings');
  return response.dpae_settings;
};

export const getDpaeDetail = async (dpaeId: string): Promise<GetDpaeDetailResponse> => {
  const { response } = await apiV3<GetDpaeDetailResponse>(`v3/dpae/${dpaeId}`);
  return response;
};

export const submitDpae = async (dpaeId: number, departmentId: string): Promise<{ success: boolean }> => {
  const { response } = await apiV3<{ success: boolean }>('v3/dpae/submit', {
    method: 'POST',
    body: JSON.stringify({
      departmentId,
      dpae_id: dpaeId,
    }),
  });
  return response;
};

export const resubmitDpae = async (dpaeId: number, departmentId: string): Promise<{ success: boolean }> => {
  const { response } = await apiV3<{ success: boolean }>('v3/dpae/resubmit', {
    method: 'POST',
    body: JSON.stringify({
      departmentId,
      dpae_id: dpaeId,
    }),
  });
  return response;
};

export const revalidateDpae = async (
  dpaeId: number,
  departmentId: string
): Promise<{
  success: boolean;
  dpae?: { id: number; status: DpaeType['status']; can_submit: boolean };
  validation_errors?: string[];
}> => {
  const { response } = await apiV3<{
    success: boolean;
    dpae?: { id: number; status: DpaeType['status']; can_submit: boolean };
    validation_errors?: string[];
  }>('v3/dpae/revalidate', {
    method: 'POST',
    body: JSON.stringify({
      departmentId,
      dpae_id: dpaeId,
    }),
  });
  return response;
};

export const deleteDpae = async (dpaeId: string): Promise<{ success: boolean }> => {
  const { response } = await apiV3<{ success: boolean }>(`v3/dpae/${dpaeId}`, {
    method: 'DELETE',
  });
  return response;
};

export const createDpaeManual = async (
  payload: CreateDpaeManualPayload
): Promise<{ success: boolean; dpae: DpaeType }> => {
  const { response } = await apiV3<{ success: boolean; dpae: DpaeType }>('v3/dpae/create-manual', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
};

export const updateDpaeManual = async (
  dpaeId: number,
  payload: UpdateDpaeManualPayload
): Promise<{ success: boolean; dpae: DpaeType }> => {
  const { response } = await apiV3<{ success: boolean; dpae: DpaeType }>(`v3/dpae/${dpaeId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};
