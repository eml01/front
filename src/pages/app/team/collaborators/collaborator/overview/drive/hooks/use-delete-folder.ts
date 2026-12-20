import { deleteFolder } from '../api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useDeleteFolder = (onSuccess: () => void, onError: (error: any, folderId: string) => void) => {
  const queryClient = useQueryClient();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-folder'],
    mutationFn: (folderId: string) => deleteFolder(folderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['get-folders'] });
      onSuccess();
    },
    onError: (error, folderId) => {
      onError(error, folderId);
    },
  });

  return {
    deleteFolder: mutate,
    isLoading,
  };
};
