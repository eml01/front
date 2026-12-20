import api from '@/api';
import apiV3 from '@/api/v3';
import { PickerType } from '../redux/store';
import {
  CreateScheduleCommentPayload,
  DeleteScheduleTemplatePayload,
  UnpublishShiftsPayload,
  V4ScheduleDimonas,
  UpdateDailyTurnoverPayload,
  UpdateScheduleCommentPayload,
  UpdateScheduleTemplatePayload,
  V3ScheduleResponse,
  V4BirthdayResponse,
  V4CommentResponse,
  V4DailyTurnoverResponse,
  V4ScheduleTurnoverResponse,
  V4TagsByShiftIdResponse,
  V4TurnoverTemplateResponse,
  UpdateProSyncError,
  V4UpdateProShiftsResponse,
  V4WeatherResponse,
  ValidateShiftsPayload,
} from '../types/index';

export const getTurnoverTemplates = async () => {
  const { response } = await api<{ data: V4TurnoverTemplateResponse[] }>(`turnover-quota-templates`);
  return response.data;
};

export const getScheduleTurnover = async (startDate: string, endDate: string, sectionId?: string) => {
  const { response } = await api<{
    data: V4ScheduleTurnoverResponse;
  }>(
    `turnover-quota-templates/schedule?startDate=${startDate}&endDate=${endDate}${
      sectionId ? `&sectionId=${sectionId}` : ''
    }`,
  );
  return response.data;
};

export const getDailyTurnover = async (startDate: string, endDate: string, sectionId?: string) => {
  const { response } = await api<{ data: V4DailyTurnoverResponse }>(
    `insights?startDate=${startDate}&endDate=${endDate}${sectionId ? `&sectionId=${sectionId}` : ''}`,
  );
  return response.data;
};

export const updateScheduleTemplate = async (payload: UpdateScheduleTemplatePayload) => {
  await api<null>(`turnover-quota-templates/schedule-apply`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return null;
};

export const updateDailyTurnover = async (payload: UpdateDailyTurnoverPayload) => {
  await api<null>(`insights/daily-turnover`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return null;
};

export const getComments = async (startDate: string, endDate: string) => {
  const { response } = await api<{ data: V4CommentResponse[] }>(
    `schedule/day-comments?startDate=${startDate}&endDate=${endDate}`,
  );
  return response.data;
};

export const createComment = async (payload: CreateScheduleCommentPayload) => {
  const { response } = await api<{ data: CreateScheduleCommentPayload }>(`day-comments`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response.data;
};

export const updateComment = async (commentId: string, payload: UpdateScheduleCommentPayload) => {
  const { response } = await api<{ data: UpdateScheduleCommentPayload }>(`day-comments/${commentId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  return response.data;
};

export const deleteComment = async (commentId: string) => {
  const { response } = await api<null>(`day-comments/${commentId}`, {
    method: 'DELETE',
  });

  return response;
};

export const getWeather = async () => {
  const { response } = await api<{ data: V4WeatherResponse[] }>(`schedule/weather`);
  return response.data;
};

export const getBirthdays = async (startDate: string, endDate: string) => {
  const { response } = await api<{
    data: V4BirthdayResponse[];
  }>(`schedule/birthdays?startDate=${startDate}&endDate=${endDate}`);
  return response.data;
};

export const deleteScheduleTurnover = async (payload: DeleteScheduleTemplatePayload) => {
  const { response } = await api<null>(`turnover-quota-templates/schedule`, {
    body: JSON.stringify(payload),
    method: 'DELETE',
  });

  return response;
};

export const unpublishShifts = async (payload: UnpublishShiftsPayload) => {
  const { response } = await api<null>(`shifts/unpublish`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};

export const getSchedule = async (
  sectionId: string | undefined,
  startDate: number,
  endDate: number,
  picker: PickerType,
) => {
  const { response } = await apiV3<V3ScheduleResponse>(
    `v3/shifts?${sectionId ? `sectionId=${sectionId}` : ''}&startDate=${startDate}&endDate=${endDate}&picker=${picker}`,
  );

  return response;
};

export const validateShifts = async (payload: ValidateShiftsPayload) => {
  const { response } = await api<null>(`shifts/validate`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};

export const getScheduleDimonas = async (startDate: string, endDate: string) => {
  const { response } = await api<{ data: V4ScheduleDimonas[] }>(
    `schedule/dimonas?startDate=${startDate}&endDate=${endDate}`,
  );

  return response.data;
};

export const getTagsByShiftId = async (from: string, to: string) => {
  const { response } = await api<V4TagsByShiftIdResponse>(`parameters/schedule/shifts/tags?from=${from}&to=${to}`);

  return response;
};

export const getSyncedShiftsWithUpdatePro = async () => {
  const { response } = await api<{ data: V4UpdateProShiftsResponse[] }>(`update-pro/core-shifts`);

  return response.data;
};

export const getUpdateProShiftSyncStatus = async (shiftId: string) => {
  const { response } = await api<{ data: V4UpdateProShiftsResponse[] }>(`update-pro/core-shifts?shiftId=${shiftId}`);

  return response.data[0] ?? null;
};

// The endpoint rejects more than 200 ids, and a week-view selection can exceed that.
export const UPDATE_PRO_SYNC_BATCH_SIZE = 200;

// Sequential: each shift is its own round-trip to UpdatePro, so parallel batches only add load.
export const syncShiftsWithUpdatePro = async (shiftIds: string[]) => {
  const batches: string[][] = [];

  for (let i = 0; i < shiftIds.length; i += UPDATE_PRO_SYNC_BATCH_SIZE) {
    batches.push(shiftIds.slice(i, i + UPDATE_PRO_SYNC_BATCH_SIZE));
  }

  let lastFailure: UpdateProSyncError | null = null;
  const errors: Record<string, string[] | string> = {};

  for (const batch of batches) {
    try {
      await api<null>(`update-pro/shifts/pull`, {
        method: 'POST',
        body: JSON.stringify({ shiftIds: batch }),
      });
    } catch (error) {
      lastFailure = error as UpdateProSyncError;
      Object.assign(errors, lastFailure.response?.errors ?? {});
    }
  }

  // One failure keyed by shift id, so callers keep reading `errors[shiftId]` however many batches ran.
  if (lastFailure) {
    lastFailure.response = { ...lastFailure.response, errors };

    throw lastFailure;
  }

  return null;
};

export interface V3HsBalanceResponse {
  departmentId: number;
  year: number;
  week: number;
  counters: Array<{
    recordId: number;
    totalMinutes: number;
    totalHours: number;
  }>;
}

// Lightweight overtime (HS) balance for every user of the active department.
// departmentId is auto-appended by apiV3 from the active department in storage.
export const getDepartmentHsBalance = async (year: number, week: number) => {
  const { response } = await apiV3<V3HsBalanceResponse>(`v3/counters/hs-balance?year=${year}&week=${week}`, {
    method: 'GET',
  });

  return response;
};

// Zenchef seated covers per day ('YYYY-MM-DD') and hour (0-23, a booking counts
// in every hour of its meal) and the tables/covers booked per day, for the
// hourly staffing need of departments whose insight unit is table reservations.
export interface V3ZenchefHourlyCoversResponse {
  days: Record<string, Record<number, number>>;
  // forecast: covers planned for the day (booked + what the forecast still
  // expects), set from today on when the forecast adds covers; `days` includes them
  totals: Record<string, { tables: number; covers: number; forecast?: number }>;
  // day -> arrival time ('HH:MM') -> tables/covers, for the service periods
  arrivals: Record<string, Record<string, { tables: number; covers: number }>>;
}

export const getZenchefHourlyCovers = async (start: string, end: string, sectionId?: string) => {
  const { response } = await api<V3ZenchefHourlyCoversResponse>(
    `integrations/zenchef/hourly-covers?start=${start}&end=${end}${sectionId ? `&sectionId=${sectionId}` : ''}`,
    { method: 'GET' },
  );

  return response;
};
