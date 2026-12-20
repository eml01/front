import { updateChecklist } from '../api';
import { client } from '@/ReactQueryProvider';
import { UpdateChecklistPayload } from '../types';
import { useAppState } from '@/hooks/use-app-state';
import { useMutation } from '@tanstack/react-query';

export const useUpdateChecklist = (checklistId: string, onSuccess: () => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-checklist', activeDepartmentId],
    mutationFn: (payload: UpdateChecklistPayload) => updateChecklist(checklistId, payload),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-check-lists'] });
    },
  });

  return {
    updateChecklist: mutate,
    isLoading,
  };
};
