import { useAppState } from '@/hooks/use-app-state';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { restoreCategory } from '../api';
import { ARCHIVED_RECORDS_QUERY_KEY } from './use-archived-records';
import { ARCHIVED_RESOURCES_QUERY_KEY } from './use-archived-resources';

export const useRestoreCategory = (onSuccess?: () => void, onError?: (error: unknown) => void) => {
  const { activeDepartmentId, dispatch } = useAppState();

  const refetchResources = () => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/resources`, {
        params: { departmentId: activeDepartmentId },
      })
      .then((response) => {
        dispatch({ type: 'SET_RESOURCES', payload: response.data.resources });
      })
      .catch(() => {});
  };

  const { mutate, isLoading } = useMutation({
    mutationKey: ['restore-category'],
    mutationFn: (categoryId: string) => restoreCategory(categoryId),
    onSuccess: () => {
      onSuccess?.();
      client.invalidateQueries({ queryKey: [ARCHIVED_RESOURCES_QUERY_KEY] });
      client.invalidateQueries({ queryKey: [ARCHIVED_RECORDS_QUERY_KEY] });
      refetchResources();
    },
    onError,
  });

  return {
    restoreCategory: mutate,
    isLoading,
  };
};
