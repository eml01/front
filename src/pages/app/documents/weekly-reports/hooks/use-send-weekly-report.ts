import { useMutation } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { sendWeeklyReport } from '../api';

export const useSendWeeklyReport = (onSuccess: () => void, onError: (error: any) => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutateAsync, isLoading } = useMutation({
    mutationKey: ['send-weekly-report', activeDepartmentId],
    mutationFn: (reportListId: string) => sendWeeklyReport(reportListId),
    onSuccess,
    onError,
  });

  const send = async (reportListId: string): Promise<void> => {
    await mutateAsync(reportListId).catch(() => undefined);
  };

  return {
    sendWeeklyReport: send,
    isLoading,
  };
};
