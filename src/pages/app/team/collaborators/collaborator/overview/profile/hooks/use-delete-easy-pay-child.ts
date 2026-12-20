import { deleteEasyPayChild } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

type DeleteEasyPayChildPayload = {
  childId: string;
  force?: boolean;
};

export const useDeleteEasyPayChild = (
  userRecordId: string,
  onSuccess: () => void,
  onError: (error: any, variables: DeleteEasyPayChildPayload) => void,
) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-easy-pay-child', activeDepartmentId],
    mutationFn: (payload: DeleteEasyPayChildPayload) =>
      deleteEasyPayChild(userRecordId, payload.childId, payload.force),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-profile', userRecordId] });
    },
    onError,
  });

  return {
    deleteEasyPayChild: mutate,
    isLoading,
  };
};
