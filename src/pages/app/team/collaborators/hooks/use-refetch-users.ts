import { getUsers } from '../api';
import { handleError } from '@/utils';
import { client } from '@/ReactQueryProvider';
import { useAppState } from '@/hooks/use-app-state';

export const useRefetchUsers = () => {
  const { dispatch, activeDepartmentId, activeSection } = useAppState();

  return (onSuccess?: () => void) => {
    dispatch({
      type: 'SET_LOADING_USERS',
      payload: true,
    });

    client
      .fetchQuery({
        queryKey: ['get-users', activeDepartmentId, activeSection],
        queryFn: () => getUsers(activeSection),
      })
      .then(({ users, fields }) => {
        dispatch({
          type: 'SET_USERS',
          payload: users,
        });
        dispatch({
          type: 'SET_USERS_FIELDS',
          payload: fields,
        });
      })
      .catch((error) => {
        handleError(error);
        dispatch({
          type: 'SET_USERS',
          payload: [],
        });
        dispatch({
          type: 'SET_USERS_FIELDS',
          payload: [],
        });
      })
      .finally(() => {
        onSuccess?.();
        dispatch({
          type: 'SET_LOADING_USERS',
          payload: false,
        });
      });
  };
};
