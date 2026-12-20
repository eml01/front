import { downloadUsers } from '../api';
import { DownloadUsersPayload } from '../types';
import { useAppState } from '@/hooks/use-app-state';
import { useMutation } from '@tanstack/react-query';

export const useDownloadUsers = (onSuccess: () => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['download-users', activeDepartmentId],
    mutationFn: (payload: DownloadUsersPayload) => downloadUsers(payload),
    onSuccess,
  });

  return {
    downloadUsers: mutate,
    isLoading,
  };
};
