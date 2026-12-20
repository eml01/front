import { getShiftTemplates } from '../api';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';

export const useShiftTemplates = () => {
  const { activeDepartmentId } = useAppState();

  const { data: shiftTemplates = [], isLoading: loading } = useQuery({
    queryKey: ['shift-templates', activeDepartmentId],
    queryFn: getShiftTemplates,
  });

  return {
    shiftTemplates,
    loading
  };
};
