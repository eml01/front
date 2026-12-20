import { message } from 'antd';
import { client } from '@/ReactQueryProvider';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { getTags } from '@/pages/app/components/api';

export const useRefetchTags = () => {
  const { t } = useTranslation();
  const { activeDepartmentId, dispatch} = useAppState();

  return (onSuccess?: () => void) => {
    dispatch({
      type: 'SET_LOADING_TAGS',
      payload: true,
    });

    client
      .fetchQuery({
        queryKey: ['get-tags', activeDepartmentId],
        queryFn: () => getTags(),
      })
      .then((data) => {
        dispatch({
          type: 'SET_TAGS',
          payload: data,
        });
        dispatch({
          type: 'SET_LOADING_TAGS',
          payload: false,
        });
      })
      .catch(() => {
        message.error(t('tags.fetch-failed-message'));
        dispatch({
          type: 'SET_LOADING_TAGS',
          payload: false,
        });
      })
      .finally(() => {
        onSuccess?.();
      });
  };
};
