import { createEasyPayChild } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { V4EasyPayChildren, V4EasyPayCreatePayload } from '../types/profile.types';

export const useCreateEasyPayChild = (
  userRecordId: string,
  onSuccess: (child: V4EasyPayChildren) => void,
  onError: (error: any, childId: string) => void,
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-easy-pay-child'],
    mutationFn: (payload: V4EasyPayCreatePayload) => createEasyPayChild(userRecordId, payload),
    onSuccess: (data) => {
      onSuccess(data.data);
      client.invalidateQueries({ queryKey: ['get-profile', userRecordId] });
    },
    onError: (error, variables) => onError(error, variables.id),
  });

  return {
    createEasyPayChild: mutate,
    isLoading,
  };
};
