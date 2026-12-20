import api from '@/api';
import { 
  V4ShiftTemplateDetailResponse, 
  V4ShiftTemplateResponse, 
  V4UpdateShiftTemplateDetailPayload, 
  V4UpdateShiftTemplatePayload
} from '../types';

export const getShiftTemplates = async () => {
  const { response } = await api<{ data: V4ShiftTemplateResponse[] }>(`shift-templates`);

  return response.data;
};

export const getShiftTemplateShifts = async (templateId: string): Promise<V4ShiftTemplateDetailResponse[]> => {
  const { response } = await api<{ data: V4ShiftTemplateDetailResponse[] }>(`shift-templates/${templateId}`);
  
  return response.data;
};

export const updateShiftTemplate = async (
  templateId: string,
  payload: V4UpdateShiftTemplatePayload,
) => {
  const { response } = await api<V4ShiftTemplateResponse>(`shift-templates/${templateId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response;
};

export const updateShiftTemplateDetail = async (
  templateId: string,
  detailId: string,
  payload: V4UpdateShiftTemplateDetailPayload,
) => {
  const { response } = await api<V4ShiftTemplateDetailResponse>(
    `shift-templates/${templateId}/details/${detailId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return response;
};

export const deleteShiftTemplate = async (templateId: string) => {
  const { response } = await api<null>(`shift-templates/${templateId}`, {
    method: 'DELETE',
  });
  return response;
};

export const deleteShiftTemplateDetail = async (templateId: string, detailId: string) => {
  const { response } = await api<null>(`shift-templates/${templateId}/details/${detailId}`, {
    method: 'DELETE',
  });
  return response;
};
