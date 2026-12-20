import { client } from '@/ReactQueryProvider';
import { ActionType } from '@/pages/app/hours/manage/redux/actions';
import { handleError } from '@/utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Dispatch } from 'react';
import { useDispatch } from 'react-redux';
import {
  createComment,
  deleteComment,
  deleteScheduleTurnover,
  getBirthdays,
  getComments,
  getDailyTurnover,
  getScheduleTurnover,
  getSyncedShiftsWithUpdatePro,
  getUpdateProShiftSyncStatus,
  getTurnoverTemplates,
  getWeather,
  syncShiftsWithUpdatePro,
  unpublishShifts,
  updateComment,
  updateDailyTurnover,
  updateScheduleTemplate,
  validateShifts,
  getScheduleDimonas,
  getZenchefHourlyCovers,
} from '../api';
import {
  CreateScheduleCommentPayload,
  DeleteScheduleTemplatePayload,
  UnpublishShiftsPayload,
  UpdateDailyTurnoverPayload,
  UpdateScheduleCommentPayload,
  UpdateScheduleTemplatePayload,
  V4BirthdayResponse,
  V4CommentResponse,
  V4DailyTurnoverResponse,
  V4ScheduleTurnoverResponse,
  V4TurnoverTemplateResponse,
  V4WeatherResponse,
  ValidateShiftsPayload,
  V4ScheduleDimonas,
  V4UpdateProShiftsResponse,
} from '../types';
import { useAppState } from '@/hooks/use-app-state';

export const useTurnoverTemplates = (
  enabled: boolean,
): {
  turnoverTemplates?: V4TurnoverTemplateResponse[];
  loading: boolean;
} => {
  const { data: turnoverTemplates, isLoading: loading } = useQuery({
    queryKey: ['get-turnover-templates'],
    queryFn: () => getTurnoverTemplates(),
    enabled,
  });

  return {
    loading,
    turnoverTemplates,
  };
};

export const useScheduleTurnover = (
  startDate: string,
  endDate: string,
  sectionId?: string,
): {
  scheduleTurnover?: V4ScheduleTurnoverResponse;
  loading: boolean;
} => {
  const { data: scheduleTurnover, isLoading: loading } = useQuery({
    queryKey: ['get-schedule-turnover-template', startDate, endDate, sectionId],
    queryFn: () => getScheduleTurnover(startDate, endDate, sectionId),
  });

  return {
    loading,
    scheduleTurnover,
  };
};

export const useDailyTurnover = (
  startDate: string,
  endDate: string,
  enabled: boolean,
  sectionId?: string,
): {
  dailyTurnover?: V4DailyTurnoverResponse;
  loading: boolean;
} => {
  const { data: dailyTurnover, isLoading: loading } = useQuery({
    queryKey: ['get-daily-turnover', startDate, endDate, sectionId],
    queryFn: () => getDailyTurnover(startDate, endDate, sectionId),
    enabled,
  });

  return {
    loading,
    dailyTurnover,
  };
};

export const useUpdateScheduleTurnover = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-schedule-turnover'],
    mutationFn: (payload: UpdateScheduleTemplatePayload) => updateScheduleTemplate(payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-schedule-turnover-template'] });
      onSuccess();
    },
  });

  return {
    updateScheduleTurnover: mutate,
    isLoading,
  };
};

export const useUpdateDailyTurnover = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-daily-turnover'],
    mutationFn: (payload: UpdateDailyTurnoverPayload) => updateDailyTurnover(payload),
    onSuccess,
  });

  return {
    updateDailyTurnover: mutate,
    isLoading,
  };
};

export const useScheduleComments = (
  startDate: string,
  endDate: string,
): {
  comments?: V4CommentResponse[];
  loading: boolean;
} => {
  const { data: comments, isLoading: loading } = useQuery({
    queryKey: ['get-schedule-comments', startDate, endDate],
    queryFn: () => getComments(startDate, endDate),
  });

  return {
    comments,
    loading,
  };
};

export const useCreateScheduleComment = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['create-schedule-comment'],
    mutationFn: (payload: CreateScheduleCommentPayload) => createComment(payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-schedule-comments'] });
      onSuccess();
    },
  });

  return {
    createScheduleComment: mutate,
    isLoading,
  };
};

export const useUpdateScheduleComment = (commentId: string, onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-schedule-comment'],
    mutationFn: (payload: UpdateScheduleCommentPayload) => updateComment(commentId, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-schedule-comments'] });
      onSuccess();
    },
  });

  return {
    updateScheduleComment: mutate,
    isLoading,
  };
};

export const useDeleteScheduleComment = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-schedule-comment'],
    mutationFn: (commentId: string) => deleteComment(commentId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-schedule-comments'] });
      onSuccess();
    },
  });

  return {
    deleteScheduleComment: mutate,
    isLoading,
  };
};

export const useWeather = (): {
  weather?: V4WeatherResponse[];
  loading: boolean;
} => {
  const { data: weather, isLoading: loading } = useQuery({
    queryKey: ['get-weather'],
    queryFn: () => getWeather(),
  });

  return {
    loading,
    weather,
  };
};

export const useBirthdays = (
  startDate: string,
  endDate: string,
): {
  birthdays?: V4BirthdayResponse[];
  loading: boolean;
} => {
  const { data: birthdays, isLoading: loading } = useQuery({
    queryKey: ['get-birthdays', startDate, endDate],
    queryFn: () => getBirthdays(startDate, endDate),
  });

  return {
    loading,
    birthdays,
  };
};

export const useScheduleDimonas = (
  startDate: string,
  endDate: string,
): {
  scheduleDimonas?: V4ScheduleDimonas[];
  loading: boolean;
} => {
  const { activeDepartmentId } = useAppState();
  const { data: scheduleDimonas, isLoading: loading } = useQuery({
    queryKey: ['get-schedule-dimonas', startDate, endDate, activeDepartmentId],
    queryFn: () => getScheduleDimonas(startDate, endDate),
  });

  return {
    loading,
    scheduleDimonas,
  };
};

export const useDeleteScheduleTurnover = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['delete-schedule-turnover'],
    mutationFn: (payload: DeleteScheduleTemplatePayload) => deleteScheduleTurnover(payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-schedule-turnover-template'] });
      onSuccess();
    },
  });

  return {
    deleteScheduleTurnover: mutate,
    isLoading,
  };
};

export const useUnpublishShifts = (onSuccess: () => void, onMutate?: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['unpublish-shifts'],
    mutationFn: (payload: UnpublishShiftsPayload) => unpublishShifts(payload),
    onMutate,
    onSuccess,
    onError: (error) => handleError(error),
  });

  return {
    unpublishShifts: mutate,
    isLoading,
  };
};

export const useValidateShifts = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['validate-shifts'],
    mutationFn: (payload: ValidateShiftsPayload) => validateShifts(payload),
    onSuccess,
  });

  return {
    validateShifts: mutate,
    isLoading,
  };
};

export const useFetchUpdateProShiftIds = () => {
  const { activeDepartment } = useAppState();
  const hoursDispatch: Dispatch<ActionType> = useDispatch();

  return () => {
    client
      .fetchQuery({
        queryKey: ['get-shifts-synced-with-update-pro', activeDepartment?.id],
        queryFn: () => getSyncedShiftsWithUpdatePro(),
      })
      .then((data) => {
        hoursDispatch({
          type: 'SET_UPDATE_PRO_SHIFT_IDS',
          payload: data.map((d) => d.shiftId),
        });
        hoursDispatch({
          type: 'SET_UPDATE_PRO_FAILED_SHIFT_IDS',
          payload: data.filter((d) => d.syncStatus !== 'synced').map((d) => d.shiftId),
        });
        hoursDispatch({
          type: 'SET_UPDATE_PRO_LAST_ATTEMPT_AT',
          payload: data.reduce<Record<string, string>>((byShiftId, d) => {
            if (d.lastAttemptAt) {
              byShiftId[d.shiftId] = d.lastAttemptAt;
            }

            return byShiftId;
          }, {}),
        });
      })
      .catch((err) => handleError(err));
  };
};

export const useSyncShiftsWithUpdatePro = (onSuccess: () => void) => {
  const fetchUpdateProShiftIds = useFetchUpdateProShiftIds();

  const { mutate, isLoading } = useMutation({
    mutationKey: ['sync-shifts-with-update-pro'],
    mutationFn: (shiftIds: string[]) => syncShiftsWithUpdatePro(shiftIds),
    onError: (error) => handleError(error),
    onSuccess: () => {
      onSuccess();
    },
    onSettled: () => {
      fetchUpdateProShiftIds();
    },
  });

  return {
    syncShiftsWithUpdatePro: mutate,
    isLoading,
  };
};

export const useUpdateProShiftSyncStatus = (
  shiftId: string,
  enabled: boolean,
): {
  updateProSyncStatus?: V4UpdateProShiftsResponse | null;
  loading: boolean;
} => {
  const { activeDepartment } = useAppState();

  const { data: updateProSyncStatus, isLoading: loading } = useQuery({
    queryKey: ['update-pro-shift-sync-status', activeDepartment?.id, shiftId],
    queryFn: () => getUpdateProShiftSyncStatus(shiftId),
    enabled,
  });

  return {
    updateProSyncStatus,
    loading,
  };
};

export const useSyncSingleShiftWithUpdatePro = (
  shiftId: string,
  { onSuccess, onError }: { onSuccess?: () => void; onError?: (error: unknown) => void } = {},
) => {
  const { activeDepartment } = useAppState();
  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const fetchUpdateProShiftIds = useFetchUpdateProShiftIds();

  const { mutate, isLoading: isSyncing } = useMutation({
    mutationKey: ['sync-single-shift-with-update-pro', shiftId],
    mutationFn: () => syncShiftsWithUpdatePro([shiftId]),
    onSuccess,
    onError,
    onSettled: () => {
      fetchUpdateProShiftIds();
      client.invalidateQueries({
        queryKey: ['update-pro-shift-sync-status', activeDepartment?.id, shiftId],
      });
      hoursDispatch({ type: 'TRIGGER_SCHEDULE_REFRESH' });
    },
  });

  return {
    sync: mutate,
    isSyncing,
  };
};

/**
 * Zenchef covers of the period, for departments that pilot their staffing from
 * table reservations (unit "Réservation de tables" + need "Sur base des tables");
 * nothing is fetched otherwise (coversMode false).
 */
export const useZenchefHourlyCovers = (startDate: string, endDate: string, sectionId: string | undefined) => {
  const { activeDepartment } = useAppState();
  const coversMode =
    (activeDepartment?.scheduleParams?.staffing_insight_type ?? activeDepartment?.scheduleParams?.insight_type) ===
      'table_reservations' &&
    activeDepartment?.scheduleParams?.staff_quota_calculation_method === 'insights_based';

  const { data, isLoading: loading } = useQuery({
    queryKey: ['zenchef-hourly-covers', startDate, endDate, sectionId],
    queryFn: () => getZenchefHourlyCovers(startDate, endDate, sectionId),
    enabled: coversMode && !!startDate && !!endDate,
  });

  return {
    coversMode,
    loading,
    coversByDay: data?.days,
    coversTotals: data?.totals,
    coversArrivals: data?.arrivals,
  };
};
