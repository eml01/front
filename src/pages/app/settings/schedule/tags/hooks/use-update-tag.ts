import { updateTag } from '../api';
import { V4UpdateTagPayload } from '../types';
import { useRefetchTags } from './use-refetch-tags';
import { useMutation } from '@tanstack/react-query';

export const useUpdateTag = (tagId: string, onSuccess: () => void, onError: (error: any) => void) => {
  const refetch = useRefetchTags();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-tag', tagId],
    mutationFn: (payload: V4UpdateTagPayload) => updateTag(tagId, payload),
    onSuccess: () => {
      onSuccess();
      refetch();
    },
    onError,
  });

  return {
    updateTag: mutate,
    isLoading,
  };
};

