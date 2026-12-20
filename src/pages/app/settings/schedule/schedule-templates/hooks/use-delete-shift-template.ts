import { deleteShiftTemplate } from '../api';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';

export const useDeleteShiftTemplate = (
  onSuccess: () => void,
  onError: (error: unknown) => void,
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-shift-template'],
    mutationFn: (templateId: string) => deleteShiftTemplate(templateId),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['shift-templates'] });
    },
    onError,
  });

  return {
    deleteShiftTemplate: mutate,
    isLoading,
  };
};
