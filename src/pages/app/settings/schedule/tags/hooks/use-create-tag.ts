import { createTag } from '../api';
import { V4CreateTagPayload } from '../types';
import { useRefetchTags } from './use-refetch-tags';
import { useMutation } from '@tanstack/react-query';
import { V4TagsResponse } from '@/pages/app/components/types';

export const useCreateTag = (onSuccess: (tag: V4TagsResponse) => void, onError: (error: any) => void) => {
  const refetch = useRefetchTags();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-tag'],
    mutationFn: (payload: V4CreateTagPayload) => createTag(payload),
    onSuccess: (data) => {
      onSuccess(data);
      refetch();
    },
    onError,
  });

  return {
    createTag: mutate,
    isLoading,
  };
};



