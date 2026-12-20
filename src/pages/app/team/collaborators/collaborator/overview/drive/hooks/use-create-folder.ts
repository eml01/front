import { createFolder } from '../api';
import { CreateFolderPayload, DriveFolder } from '../types';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useCreateFolder = (onSuccess: (folder: DriveFolder) => void, onError: (error: any) => void) => {
  const queryClient = useQueryClient();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-folder'],
    mutationFn: (payload: CreateFolderPayload) => createFolder(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['get-folders'] });
      onSuccess(data);
    },
    onError,
  });

  return {
    createFolder: mutate,
    isLoading,
  };
};
