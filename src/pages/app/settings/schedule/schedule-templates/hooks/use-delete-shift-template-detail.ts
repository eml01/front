import { client } from '@/ReactQueryProvider';
import { deleteShiftTemplateDetail } from '../api';
import { useMutation } from '@tanstack/react-query';

type DeleteShiftTemplateDetailMutationPayload = {
  templateId: string;
  detailId: string;
};

export const useDeleteShiftTemplateDetail = (
  onSuccess: () => void,
  onError: (error: unknown) => void,
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-shift-template-detail'],
    mutationFn: ({ templateId, detailId }: DeleteShiftTemplateDetailMutationPayload) => deleteShiftTemplateDetail(templateId, detailId),
    onSuccess: (_data, variables) => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['shift-template-detail', variables.templateId] });
    },
    onError,
  });

  return {
    deleteShiftTemplateDetail: mutate,
    isLoading,
  };
};
