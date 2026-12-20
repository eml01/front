import { Dispatch } from 'react';
import { useDispatch } from 'react-redux';
import { client } from '@/ReactQueryProvider';
import { useAppState } from '@/hooks/use-app-state';
import { getTagsByShiftId } from '@/pages/app/hours/manage/api';
import { ActionType } from '@/pages/app/hours/manage/redux/actions';

export const useRefetchShiftTags = () => {
  const { activeDepartmentId, activeDepartment } = useAppState();
  const hoursDispatch: Dispatch<ActionType> = useDispatch();

  if (!activeDepartment?.scheduleParams?.shift_tags_enabled) {
    return () => {};
  }

  return (from: string, to: string, onSuccess?: () => void) => {
    hoursDispatch({
      type: 'SET_TAGS_BY_SHIFT_ID_LOADING',
      payload: true,
    });

    client
      .fetchQuery({
        queryKey: ['get-tags-by-shit-id', activeDepartmentId],
        queryFn: () => getTagsByShiftId(from, to),
      })
      .then((data) => {
        hoursDispatch({
          type: 'SET_TAGS_BY_SHIFT_ID',
          payload: data,
        });
        hoursDispatch({
          type: 'SET_TAGS_BY_SHIFT_ID_LOADING',
          payload: false,
        });
      })
      .catch(() => {
        hoursDispatch({
          type: 'SET_TAGS_BY_SHIFT_ID_LOADING',
          payload: false,
        });
      })
      .finally(() => {
        onSuccess?.();
      });
  };
};
