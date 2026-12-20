import { createChecklist } from '../api';
import { client } from '@/ReactQueryProvider';
import { CreateChecklistPayload } from '../types';
import { useAppState } from '@/hooks/use-app-state';
import { useMutation } from '@tanstack/react-query';

export const useCreateChecklist = (onSuccess: () => void) => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-checklist', activeDepartmentId],
    mutationFn: (payload: CreateChecklistPayload) => createChecklist(payload),
    onSuccess: () => {
      onSuccess();
      client.invalidateQueries({ queryKey: ['get-check-lists'] });
    },
  });

  return {
    createChecklist: mutate,
    isLoading,
  };
};
