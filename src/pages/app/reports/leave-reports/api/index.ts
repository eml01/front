import apiV3 from '@/api/v3';
import { AllAbsenceStats } from '../types';

export const getAllAbsencesStats = async (departmentId: number, start: number, end: number) => {
  const { response } = await apiV3<AllAbsenceStats>(
    `v3/users/absence-recap?departmentId=${departmentId}&start=${start}&end=${end}`,
  );

  return response;
};
