import { useMutation } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { client } from '@/ReactQueryProvider';
import { handleError } from '@/utils';
import { reopenPendingRegistration } from '../api';

export const useReopenPendingRegistration = () => {
  const { t } = useTranslation();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['reopen-pending-registration'],
    mutationFn: (hash: string) => reopenPendingRegistration(hash),
    onSuccess: () => {
      message.success(t('pending-registrations.messages.reopened'));
      client.invalidateQueries({ queryKey: ['pending-registrations'] });
    },
    onError: (error) => {
      handleError(error);
    },
  });

  return {
    reopenRegistration: mutate,
    isReopening: isLoading,
  };
};
