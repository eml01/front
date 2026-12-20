import api from '@/api';
import { ExportActivityReportPayload } from '../types';

export const exportActivityReport = async (params: ExportActivityReportPayload) => {
  return await api(`reports/activity-reports/export`, {
    method: 'POST',
    responseType: 'arraybuffer',
    body: JSON.stringify(params),
  });
};
