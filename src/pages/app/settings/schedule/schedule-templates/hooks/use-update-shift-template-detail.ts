import { handleError } from '@/utils';
import { client } from '@/ReactQueryProvider';
import { updateShiftTemplateDetail } from '../api';
import { useMutation } from '@tanstack/react-query';
import { V4UpdateShiftTemplateDetailPayload } from '../types';

type UpdateShiftTemplateDetailMutationPayload = {
  templateId: string;
  detailId: string;
  payload: V4UpdateShiftTemplateDetailPayload;
};

export const useUpdateShiftTemplateDetail = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-shift-template-detail'],
    mutationFn: ({ templateId, detailId, payload }: UpdateShiftTemplateDetailMutationPayload) => updateShiftTemplateDetail(templateId, detailId, payload),
    onSuccess: (_data, variables) => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['shift-template-detail', variables.templateId] });
    },
    onError: (error) => handleError(error),
  });

  return {
    updateShiftTemplateDetail: mutate,
    isLoading,
  };
};
