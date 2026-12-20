import { editEasyPayChild } from '../api';
import { useMutation } from '@tanstack/react-query';
import { V4EasyPayEditPayload } from '../types/profile.types';

export const useUpdateEasyPayChild = (
  userRecordId: string,
  onSuccess: () => void,
  onError: (error: any, childId: string) => void,
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-easy-pay-child'],
    mutationFn: (payload: V4EasyPayEditPayload) => editEasyPayChild(userRecordId, payload),
    onSuccess,
    onError: (error, variables) => onError(error, variables.id),
  });

  return {
    updateEasyPayChild: mutate,
    isLoading,
  };
};
