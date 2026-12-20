import apiV3 from '@/api/v3';
import { AbsenceStats, IndicatorStats } from '../types';

export const getAbsencesStats = async (userId: string) => {
  const { response } = await apiV3<AbsenceStats>(`v3/users/${userId}/absences-stats`);

  return response;
};

export const getIndicatorStats = async (userId: string) => {
  const { response } = await apiV3<IndicatorStats>(`v3/users/${userId}/indicators-stats`);

  return response;
};
