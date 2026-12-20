import { useQuery } from '@tanstack/react-query';
import { getChecklistByShift } from '../api/index';
import { V4ChecklistInstance } from '../types';

export const useGetChecklistByShift = (shiftId?: string, enabled = true): {
  checklistInstance: V4ChecklistInstance | null;
  loading: boolean;
} => {
  const { data: checklistInstance, isLoading: loading } = useQuery({
    queryKey: ['get-checklist-by-shift', shiftId],
    queryFn: () => getChecklistByShift(shiftId!),
    enabled: enabled && !!shiftId,
  });

  return {
    loading,
    checklistInstance: checklistInstance ?? null,
  };
};
