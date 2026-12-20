import api from '@/api';
import {
  ApplyCalibrationBracket,
  CalibrationResponse,
  CoversAnalyticsResponse,
  ZenchefRoom,
  ZenchefRoomsResponse,
  ZenchefServicePeriod,
  ZenchefServicesResponse,
  ZenchefSetupApplyResponse,
  ZenchefSetupStatus,
  ZenchefStatusResponse,
} from '../types';

// Served by the V4 API (app/Shyfter/Zenchef); departmentId + Authorization are injected by the api client.

export const getCoversAnalytics = async (start: string, end: string): Promise<CoversAnalyticsResponse> => {
  const { response } = await api<CoversAnalyticsResponse>(
    `integrations/zenchef/covers-analytics?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`,
  );
  return response;
};

export const getZenchefCalibration = async (weeks: number): Promise<CalibrationResponse> => {
  const { response } = await api<CalibrationResponse>(
    `integrations/zenchef/calibration?weeks=${encodeURIComponent(String(weeks))}`,
  );
  return response;
};

export const applyZenchefCalibration = async (
  balance: ApplyCalibrationBracket[],
): Promise<{ success: boolean; applied: number }> => {
  const { response } = await api<{ success: boolean; applied: number }>('integrations/zenchef/calibration/apply', {
    method: 'POST',
    body: JSON.stringify({ balance }),
  });
  return response;
};

export const getZenchefStatus = async (): Promise<ZenchefStatusResponse> => {
  const { response } = await api<ZenchefStatusResponse>('integrations/zenchef/status');
  return response;
};

export const getZenchefRooms = async (): Promise<ZenchefRoomsResponse> => {
  const { response } = await api<ZenchefRoomsResponse>('integrations/zenchef/rooms');
  return response;
};

export const updateZenchefRooms = async (
  rooms: Pick<ZenchefRoom, 'zenchef_room_id' | 'section_id'>[],
): Promise<{ success: boolean; updated: number }> => {
  const { response } = await api<{ success: boolean; updated: number }>('integrations/zenchef/rooms', {
    method: 'POST',
    body: JSON.stringify({ rooms }),
  });
  return response;
};

export const updateZenchefSettings = async (
  mealMinutes: number,
): Promise<{ success: boolean; meal_minutes: number }> => {
  const { response } = await api<{ success: boolean; meal_minutes: number }>('integrations/zenchef/settings', {
    method: 'POST',
    body: JSON.stringify({ meal_minutes: mealMinutes }),
  });
  return response;
};

export const getZenchefServices = async (): Promise<ZenchefServicesResponse> => {
  const { response } = await api<ZenchefServicesResponse>('integrations/zenchef/services');
  return response;
};

export const applyZenchefServices = async (
  services: ZenchefServicePeriod[],
): Promise<{ success: boolean; applied: number }> => {
  const { response } = await api<{ success: boolean; applied: number }>('integrations/zenchef/services', {
    method: 'POST',
    body: JSON.stringify({ services }),
  });
  return response;
};

export const getZenchefSetup = async (): Promise<ZenchefSetupStatus> => {
  const { response } = await api<ZenchefSetupStatus>('integrations/zenchef/setup');
  return response;
};

export const applyZenchefSetup = async (): Promise<ZenchefSetupApplyResponse> => {
  const { response } = await api<ZenchefSetupApplyResponse>('integrations/zenchef/setup', { method: 'POST' });
  return response;
};
