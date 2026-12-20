import { client } from '@/ReactQueryProvider';
import { useMutation, useQuery } from '@tanstack/react-query';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';
import { deleteUserCustomFile, getUserCustomFiles, toggleShareUserCustomFile, uploadUserCustomFiles } from '../api';

export const useCustomFiles = (userRecordId?: string) => {
  const { t } = useTranslation();

  const { data: files = [], isLoading } = useQuery({
    queryKey: ['user-custom-files', userRecordId],
    queryFn: () => getUserCustomFiles(userRecordId!),
    enabled: !!userRecordId,
  });

  const { mutate: uploadFiles, isLoading: isUploading } = useMutation({
    mutationFn: (files: File[]) => uploadUserCustomFiles(userRecordId!, files),
    onSuccess: async () => {
      message.success(t('USERS.CUSTOM_FILES_UPLOADED'));
      await client.invalidateQueries({ queryKey: ['user-custom-files', userRecordId] });
    },
    onError: () => {
      message.error(t('GLOBAL.ERROR'));
    },
  });

  const { mutate: deleteFile, isLoading: isDeleting, variables: deleteVariables } = useMutation({
    mutationFn: (fileId: string) => deleteUserCustomFile(userRecordId!, fileId),
    onSuccess: async () => {
      message.success(t('USERS.CUSTOM_FILE_DELETED'));
      await client.invalidateQueries({ queryKey: ['user-custom-files', userRecordId] });
    },
    onError: () => {
      message.error(t('GLOBAL.ERROR'));
    },
  });

  const { mutate: toggleShare, isLoading: isTogglingShare, variables: toggleShareVariables } = useMutation({
    mutationFn: (fileId: string) => toggleShareUserCustomFile(userRecordId!, fileId),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['user-custom-files', userRecordId] });
    },
    onError: () => {
      message.error(t('GLOBAL.ERROR'));
    },
  });

  return {
    files,
    isLoading,
    uploadFiles,
    isUploading,
    deleteFile,
    isDeletingFile: isDeleting,
    deletingFileId: deleteVariables,
    toggleShare,
    isTogglingShare,
    togglingShareFileId: toggleShareVariables,
  };
};
