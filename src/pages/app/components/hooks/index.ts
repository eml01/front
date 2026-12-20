import { client } from '@/ReactQueryProvider';
import { v4PrintSchedulePayload } from '../types';
import { getShiftExtraInfo, printSchedule } from '../api';
import { useMutation, useQuery } from '@tanstack/react-query';

export * from './useGetAllNotifications';
export * from './useGetAllUnreadNotifications';
export * from './useMarkNotificationAsRead';
export * from './useClearPageNotifications';
export * from './useClearAllNotifications';
export * from './useGetSmartAnalyticsStatus';
export * from './useRefetchShiftTags';
export * from './useRandstadLocations';
export * from './useRandstadPositions';
export * from './useRandstadTalents';
export * from './useRandstadShiftOrder';
export * from './useUpdateRandstadProfilePosition';

export const usePrintSchedule = (
  onSuccess: () => void,
  onDirectDownloadSuccess: () => void,
  directDownload: boolean,
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['print-schedule'],
    mutationFn: (payload: v4PrintSchedulePayload) => printSchedule(payload, directDownload),
    onSuccess: (data) => {
      if (directDownload) {
        const { response: fileBlob, headers } = data as { response: Blob; headers: Headers };

        const contentDisposition = headers.get('content-disposition');
        const contentType = headers.get('content-type');

        let filename = 'download';
        if (contentDisposition && contentDisposition.includes('filename=')) {
          filename = contentDisposition.split('filename=')[1].replace(/['"]/g, '');
        }

        const blob = new Blob([fileBlob], { type: contentType || 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();

        onDirectDownloadSuccess();

        return;
      }

      client.invalidateQueries({ queryKey: ['get-schedule-turnover-template'] });
      onSuccess();
    },
  });

  return {
    printSchedule: mutate,
    isLoading,
  };
};

export const useShiftExtraInfo = (shiftId: string, enabled: boolean) => {
  const { data: shiftExtraInfo, isLoading } = useQuery({
    queryKey: ['shift-extra-info', shiftId],
    queryFn: () => getShiftExtraInfo(shiftId),
    enabled,
  });

  return {
    shiftExtraInfo,
    isLoading,
  };
};
