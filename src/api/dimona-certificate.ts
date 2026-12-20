import apiV3 from './v3';
import {
  DimonaCertificateEvent,
  DimonaCertificatePromptResponse,
  DimonaCertificateStep,
  DimonaCredentialsResponse,
} from '@/types/dimona-certificate.model';

// GET /api/v3/dimona/certificate/prompt
export const getDimonaCertificatePrompt = async (): Promise<DimonaCertificatePromptResponse> => {
  const { response } = await apiV3<DimonaCertificatePromptResponse>('v3/dimona/certificate/prompt', { method: 'GET' });
  return response;
};

// POST /api/v3/dimona/certificate/credentials
export const postDimonaCredentials = async (
  credentials: { onssId: number; clientId: string }[],
): Promise<DimonaCredentialsResponse> => {
  const { response } = await apiV3<DimonaCredentialsResponse>('v3/dimona/certificate/credentials', {
    method: 'POST',
    body: JSON.stringify({ credentials }),
  });
  return response;
};

// POST /api/v3/dimona/certificate/risk-acknowledgement
export const postDimonaCertificateRiskAcknowledgement = async (confirmation: string): Promise<void> => {
  await apiV3('v3/dimona/certificate/risk-acknowledgement', {
    method: 'POST',
    body: JSON.stringify({ confirmation }),
  });
};

// POST /api/v3/dimona/certificate/event
export const postDimonaCertificateEvent = async (
  type: DimonaCertificateEvent,
  step?: DimonaCertificateStep,
): Promise<void> => {
  await apiV3('v3/dimona/certificate/event', {
    method: 'POST',
    body: JSON.stringify({ type, step }),
  });
};
