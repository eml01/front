import { useMutation } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { client } from '@/ReactQueryProvider';
import { UpdateRegistrationEmailPayload } from '../types';
import { updateRegistrationEmail } from '../api';

type UpdateRegistrationEmailMutationPayload = UpdateRegistrationEmailPayload & {
  hash: string;
};

export const useUpdateRegistrationEmail = (onComplete?: () => void, onError?: (error: unknown) => void) => {
  const { t } = useTranslation();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-registration-email'],
    mutationFn: ({ hash, ...payload }: UpdateRegistrationEmailMutationPayload) =>
      updateRegistrationEmail(hash, payload),
    onSuccess: () => {
      message.success(t('USERS.PENDING_REGISTRATIONS.SUCCESSFULLY_UPDATED'));
      client.invalidateQueries({ queryKey: ['pending-registrations'] });
      onComplete?.();
    },
    onError: (error) => {
      onError?.(error);
    },
  });

  return {
    updateEmail: mutate,
    isUpdating: isLoading,
  };
};
