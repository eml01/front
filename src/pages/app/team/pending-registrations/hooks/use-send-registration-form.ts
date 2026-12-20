import { useMutation } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { client } from '@/ReactQueryProvider';
import { handleError } from '@/utils';
import { sendRegistrationForm } from '../api';

export const useSendRegistrationForm = () => {
  const { t } = useTranslation();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['send-registration-form'],
    mutationFn: (hash: string) => sendRegistrationForm(hash),
    onSuccess: () => {
      message.success(t('SELF_SERVICE.MESSAGES.INVATION_EMAIL_SENT'));
      client.invalidateQueries({ queryKey: ['pending-registrations'] });
    },
    onError: (error) => {
      handleError(error);
    },
  });

  return {
    sendForm: mutate,
    isSending: isLoading,
  };
};
