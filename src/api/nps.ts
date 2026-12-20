import apiV3 from './v3';
import { NpsEventType, NpsPendingResponse, NpsResponsePayload } from '@/types/nps.model';

// GET /api/v3/nps/pending
export const getNpsPending = async (): Promise<NpsPendingResponse> => {
  const { response } = await apiV3<NpsPendingResponse>('v3/nps/pending', { method: 'GET' });
  return response;
};

// POST /api/v3/nps/{invitation}/event
export const postNpsEvent = async (
  invitationId: number,
  eventType: NpsEventType,
  payload?: Record<string, unknown>,
): Promise<void> => {
  await apiV3(`v3/nps/${invitationId}/event`, {
    method: 'POST',
    body: JSON.stringify({ event_type: eventType, payload }),
  });
};

// POST /api/v3/nps/{invitation}/response
export const postNpsResponse = async (invitationId: number, payload: NpsResponsePayload): Promise<void> => {
  await apiV3(`v3/nps/${invitationId}/response`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};
