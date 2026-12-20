import { deleteTag } from '../api';
import { useRefetchTags } from './use-refetch-tags';
import { useMutation } from '@tanstack/react-query';

export const useDeleteTag = (onSuccess: () => void, onError: (error: any, tagId: string) => void) => {
  const refetch = useRefetchTags();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-tag'],
    mutationFn: (p: { tagId: string; force?: boolean }) => deleteTag(p.tagId, p.force),
    onSuccess: () => {
      onSuccess();
      refetch();
    },
    onError: (error, variables) => {
      onError(error, variables.tagId);
    },
  });

  return {
    deleteTag: mutate,
    isLoading,
  };
};
