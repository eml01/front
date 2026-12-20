import api from '@/api';

interface BulkExportParams {
  start: string;
  end: string;
  recordIds: string[];
}

export const bulkExportAttendanceSheets = async (params: BulkExportParams) => {
  const { response } = await api<null>('reports/attendance-sheets/bulk', {
    method: 'POST',
    body: JSON.stringify(params),
  });

  return response;
};
