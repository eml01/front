import { useMutation } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { client } from '@/ReactQueryProvider';
import { handleError } from '@/utils';
import { completePendingRegistration } from '../api';

export const useCompletePendingRegistration = () => {
  const { t } = useTranslation();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['complete-pending-registration'],
    mutationFn: (hash: string) => completePendingRegistration(hash),
    onSuccess: () => {
      message.success(t('SELF_SERVICE.MESSAGES.MARKED_AS_COMPLETED'));
      client.invalidateQueries({ queryKey: ['pending-registrations'] });
    },
    onError: (error) => {
      handleError(error);
    },
  });

  return {
    completeRegistration: mutate,
    isCompleting: isLoading,
  };
};
