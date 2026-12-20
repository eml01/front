import { importFromSocialSecretary } from '../api';
import { useAppState } from '@/hooks/use-app-state';
import { handleError } from '@/utils';
import { message } from 'antd';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

export const useSocialSecretaryImport = () => {
  const { activeDepartmentId } = useAppState();
  const { t } = useTranslation(undefined, { useSuspense: false });

  const { mutate, isLoading } = useMutation({
    mutationKey: ['social-secretary-import', activeDepartmentId],
    mutationFn: (hrPartnerName: string) => importFromSocialSecretary(hrPartnerName),
    onSuccess: () => {
      message.success(t('USERS.SOCIAL_SECRETARY_IMPORT_STARTED'));
    },
    onError: (error: any) => {
      if (error?.status === 417) {
        message.error(error?.response?.message || t('USERS.SOCIAL_SECRETARY_IMPORT_FAILED'));
      } else {
        handleError(error);
      }
    },
  });

  return {
    importFromSocialSecretary: mutate,
    isImporting: isLoading,
  };
};
