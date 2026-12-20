import api from '@/api';
import { WeeklySchedulePayload, WeeklySchedulesPaginatedResponse } from '../types';

export const getWeeklySchedules = async (page: number = 1) => {
  const { response } = await api<WeeklySchedulesPaginatedResponse>(`weekly-schedules?page=${page}`);
  return response;
};

export const updateWeeklySchedule = async (weeklyScheduleId: string, payload: WeeklySchedulePayload) => {
  const { response } = await api<null>(`weekly-schedules/${weeklyScheduleId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  return response;
};

export const createWeeklySchedule = async (payload: WeeklySchedulePayload) => {
  const { response } = await api<null>(`weekly-schedules`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return response;
};

export const deleteWeeklySchedule = async (weeklyScheduleId: string) => {
  const { response } = await api<null>(`weekly-schedules/${weeklyScheduleId}`, {
    method: 'DELETE',
  });

  return response;
};
