import { getCheckLists } from '../api/index';
import { useQuery } from '@tanstack/react-query';
import { useAppState } from '@/hooks/use-app-state';
import { GetCheckListsParams, V4ChecklistResponse } from '../types';

export const useGetChecklists = (params?: GetCheckListsParams): {
  checklists: V4ChecklistResponse;
  loading: boolean;
} => {
  const { activeDepartmentId } = useAppState();
  const { data: checklists, isLoading: loading } = useQuery({
    queryKey: ['get-check-lists', activeDepartmentId, params?.page, params?.perPage, params?.q],
    queryFn: () => getCheckLists(params),
  });

  return {
    loading,
    checklists: checklists as V4ChecklistResponse,
  };
};
