import { useMutation } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { client } from '@/ReactQueryProvider';
import { handleError } from '@/utils';
import { deletePendingRegistration } from '../api';

export const useDeletePendingRegistration = () => {
  const { t } = useTranslation();

  const { mutateAsync, isLoading } = useMutation({
    mutationKey: ['delete-pending-registration'],
    mutationFn: (hash: string) => deletePendingRegistration(hash),
    onSuccess: () => {
      message.success(t('pending-registrations.messages.deleted'));
      client.invalidateQueries({ queryKey: ['pending-registrations'] });
    },
    onError: (error) => {
      handleError(error);
    },
  });

  return {
    deleteRegistration: mutateAsync,
    isDeleting: isLoading,
  };
};
