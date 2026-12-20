import { handleError } from '@/utils';
import { useMutation } from '@tanstack/react-query';
import { bulkExportAttendanceSheets } from '../api';

export const useBulkExportAttendanceSheets = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['bulk-export-attendance-sheets'],
    mutationFn: bulkExportAttendanceSheets,
    onSuccess,
    onError: (error) => handleError(error),
  });

  return {
    bulkExport: mutate,
    isLoading,
  };
};
