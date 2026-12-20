import { updateShiftTemplate } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { V4UpdateShiftTemplatePayload } from '../types';

type UpdateShiftTemplateMutationPayload = {
  templateId: string;
  payload: V4UpdateShiftTemplatePayload;
};

export const useUpdateShiftTemplate = (
  onSuccess: () => void,
  onError: (error: unknown) => void,
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-shift-template'],
    mutationFn: ({ templateId, payload }: UpdateShiftTemplateMutationPayload) => updateShiftTemplate(templateId, payload),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['shift-templates'] });
    },
    onError,
  });

  return {
    updateShiftTemplate: mutate,
    isLoading,
  };
};
