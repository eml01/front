import apiV3 from '@/api/v3';
import { AiReport, AiReportDetailsResponse, AiReportRecurringPeriod } from '@/types/ai';

export const getAiReports = async () => {
  const { response } = await apiV3<AiReport[]>(`v3/ai/reports`);
  return response;
};

export const getAiReportDetails = async (reportId: string) => {
  const { response } = await apiV3<AiReportDetailsResponse>(`v3/ai/reports/${reportId}`);
  return response;
};

export const updateAiReportPrompt = async (reportId: string, prompt: string) => {
  const { response } = await apiV3<AiReport>(`v3/ai/reports/${reportId}/prompt`, {
    method: 'PATCH',
    body: JSON.stringify({ prompt }),
  });
  return response;
};

export interface CreateAiReportPayload {
  title: string;
  prompt: string;
  recurring: boolean;
  recurring_count?: number;
  recurring_period?: AiReportRecurringPeriod;
  recurring_end?: string;
  recurring_days?: number[];
  recipients: string[];
}

export const createAiReport = async (payload: CreateAiReportPayload) => {
  // Convert recipients array to comma-separated string
  const bodyPayload = {
    ...payload,
    recipients: payload.recipients.join(','),
  };

  const { response } = await apiV3<AiReport>(`v3/ai/reports`, {
    method: 'POST',
    body: JSON.stringify(bodyPayload),
  });
  return response;
};

export const updateAiReport = async (reportId: string, payload: CreateAiReportPayload) => {
  // Convert recipients array to comma-separated string
  const bodyPayload = {
    ...payload,
    recipients: payload.recipients.join(','),
  };

  const { response } = await apiV3<AiReport>(`v3/ai/reports/${reportId}`, {
    method: 'PATCH',
    body: JSON.stringify(bodyPayload),
  });
  return response;
};

export const deleteAiReport = async (reportId: string) => {
  const { response } = await apiV3(`v3/ai/reports/${reportId}`, {
    method: 'DELETE',
  });
  return response;
};

export const createAiReportWithPromptOnly = async (prompt: string) => {
  const { response } = await apiV3<AiReport>(`v3/ai/reports`, {
    method: 'POST',
    body: JSON.stringify({ prompt }),
  });
  return response;
};

export const sendAiReport = async (reportId: string, recipients: string[]) => {
  const { response } = await apiV3(`v3/ai/reports/${reportId}/send`, {
    method: 'POST',
    body: JSON.stringify({ recipients: recipients.join(',') }),
  });
  return response;
};
