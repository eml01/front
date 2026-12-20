import { useMutation } from '@tanstack/react-query';
import { exportActivityReport } from '../api';
import { ExportActivityReportPayload } from '../types';

export const useExportActivityReport = (onError: (error: any) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['export-activity-report'],
    mutationFn: (params: ExportActivityReportPayload) => exportActivityReport(params),
    onError,
  });

  return {
    exportActivityReport: mutate,
    isExporting: isLoading,
  };
};
