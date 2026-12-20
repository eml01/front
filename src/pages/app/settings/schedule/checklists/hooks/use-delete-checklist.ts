import { deleteChecklist } from '../api';
import { client } from '@/ReactQueryProvider';
import { useAppState } from '@/hooks/use-app-state';
import { useMutation } from '@tanstack/react-query';

export const useDeleteChecklist = (onSuccess: () => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-checklist', activeDepartmentId],
    mutationFn: (checklistId: string) => deleteChecklist(checklistId),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-check-lists'] });
    },
  });

  return {
    deleteChecklist: mutate,
    isLoading,
  };
};
