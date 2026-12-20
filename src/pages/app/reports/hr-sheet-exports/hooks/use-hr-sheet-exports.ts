import { getHrSheetExports } from '../api';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { V4HrSheetExportsResponse } from '../types';

export const useHrSheetExports = () => {
  const { activeDepartmentId } = useAppState();
  const { data: hrSheetExports = {}, isLoading } = useQuery({
    queryKey: ['get-hr-sheet-export', activeDepartmentId],
    queryFn: () => getHrSheetExports(),
  });

  return {
    hrSheetExports: hrSheetExports as V4HrSheetExportsResponse,
    isLoading,
  };
};
