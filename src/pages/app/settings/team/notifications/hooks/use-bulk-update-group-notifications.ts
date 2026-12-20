import { useMutation } from '@tanstack/react-query';
import { bulkUpdateGroupNotifications } from '../api';
import { BulkUpdateNotificationGroupPayload } from '../types';

export const useBulkUpdateGroupNotifications = (onSuccess: () => void, onError: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['bulk-update-group-notifications'],
    mutationFn: (payload: BulkUpdateNotificationGroupPayload) => bulkUpdateGroupNotifications(payload),
    onSuccess,
    onError,
  });

  return {
    bulkUpdateGroupNotifications: mutate,
    isLoading,
  };
};
