import { useMutation } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { client } from '@/ReactQueryProvider';
import { useRefetchUsers } from '@/pages/app/team/collaborators/hooks/use-refetch-users';
import { handleError } from '@/utils';
import { LinkRegistrationPayload } from '../types';
import { linkRegistrationToUser } from '../api';

type LinkRegistrationMutationPayload = LinkRegistrationPayload & {
  hash: string;
};

export const useLinkRegistrationToUser = (onComplete?: (recordId: string) => void) => {
  const { t } = useTranslation();
  const refetchUsers = useRefetchUsers();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['link-registration-to-user'],
    mutationFn: ({ hash, ...payload }: LinkRegistrationMutationPayload) => linkRegistrationToUser(hash, payload),
    onSuccess: (data, variables) => {
      message.success(t('SELF_SERVICE.MESSAGES.MARKED_AS_COMPLETED'));
      client.invalidateQueries({ queryKey: ['pending-registrations'] });
      refetchUsers(() => onComplete?.(variables.recordId));
    },
    onError: (error) => {
      handleError(error);
    },
  });

  return {
    linkToUser: mutate,
    isLinking: isLoading,
  };
};
