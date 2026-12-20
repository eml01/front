import { updateFolder } from '../api';
import { DriveFolder, UpdateFolderPayload } from '../types';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useUpdateFolder = (folderId: string, onSuccess: (folder: DriveFolder) => void, onError: (error: any) => void) => {
  const queryClient = useQueryClient();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-folder', folderId],
    mutationFn: (payload: UpdateFolderPayload) => updateFolder(folderId, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['get-folders'] });
      onSuccess(data);
    },
    onError,
  });

  return {
    updateFolder: mutate,
    isLoading,
  };
};
