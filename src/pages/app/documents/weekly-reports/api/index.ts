import api from '@/api';
import apiV3 from '@/api/v3';
import { WeeklyReportSendResponse } from '../types';

export const deleteWeeklyReports = async (reportIds: string[]) => {
  const { response } = await apiV3<null>(`v3/documents/weekly-reports`, {
    method: 'DELETE',
    body: JSON.stringify({ reportIds }),
  });

  return response;
};

export const sendWeeklyReport = async (reportListId: string) => {
  const { response } = await api<WeeklyReportSendResponse>(`schedule/weekly-reports/${reportListId}/send`, {
    method: 'POST',
  });

  return response;
};
