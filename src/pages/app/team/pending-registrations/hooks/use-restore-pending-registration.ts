import { useMutation } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { client } from '@/ReactQueryProvider';
import { handleError } from '@/utils';
import { restorePendingRegistration } from '../api';

export const useRestorePendingRegistration = () => {
  const { t } = useTranslation();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['restore-pending-registration'],
    mutationFn: (hash: string) => restorePendingRegistration(hash),
    onSuccess: () => {
      message.success(t('pending-registrations.messages.restored'));
      client.invalidateQueries({ queryKey: ['pending-registrations'] });
    },
    onError: (error) => {
      handleError(error);
    },
  });

  return {
    restoreRegistration: mutate,
    isRestoring: isLoading,
  };
};
