import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { restoreRecord } from '../api';
import { ARCHIVED_RECORDS_QUERY_KEY } from './use-archived-records';
import { ARCHIVED_RESOURCES_QUERY_KEY } from './use-archived-resources';

export const useRestoreRecord = (onSuccess?: () => void, onError?: (error: unknown) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['restore-record'],
    mutationFn: ({ resourceId, recordId }: { resourceId: string; recordId: string }) =>
      restoreRecord(resourceId, recordId),
    onSuccess: () => {
      onSuccess?.();
      client.invalidateQueries({ queryKey: [ARCHIVED_RECORDS_QUERY_KEY] });
      client.invalidateQueries({ queryKey: [ARCHIVED_RESOURCES_QUERY_KEY] });
    },
    onError,
  });

  return {
    restoreRecord: mutate,
    isLoading,
  };
};
