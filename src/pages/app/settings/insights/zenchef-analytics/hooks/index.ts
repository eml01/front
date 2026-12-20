import { client } from '@/ReactQueryProvider';
import { useMutation, useQuery } from '@tanstack/react-query';
import AppContext from '@/pages/app/context';
import { IDepartment } from '@/types/department.model';
import Axios from 'axios';
import { useCallback, useContext, useEffect, useRef } from 'react';
import {
  applyZenchefCalibration,
  applyZenchefServices,
  applyZenchefSetup,
  getCoversAnalytics,
  getZenchefCalibration,
  getZenchefRooms,
  getZenchefServices,
  getZenchefSetup,
  getZenchefStatus,
  updateZenchefRooms,
  updateZenchefSettings,
} from '../api';
import { ApplyCalibrationBracket, ZenchefRoom, ZenchefServicePeriod } from '../types';

/** While the history backfill runs, poll its progress (the figures are still filling in). */
const HISTORY_IMPORT_POLL_MS = 10000;

export const useZenchefStatus = (departmentId: string | undefined) => {
  const { data, isLoading } = useQuery({
    queryKey: ['zenchef-status', departmentId],
    queryFn: getZenchefStatus,
    enabled: Boolean(departmentId),
    refetchInterval: (status) => (status?.history_import ? HISTORY_IMPORT_POLL_MS : false),
  });

  // Each imported month (and the end of the import) changes the figures: reload them.
  const importedChunks = data?.history_import?.done ?? null;
  const previousChunks = useRef<number | null>(null);
  useEffect(() => {
    if (previousChunks.current !== null && previousChunks.current !== importedChunks) {
      client.invalidateQueries(['zenchef-covers-analytics']);
      client.invalidateQueries(['zenchef-calibration']);
    }
    previousChunks.current = importedChunks;
  }, [importedChunks]);

  return {
    installed: data?.installed ?? false,
    historyImport: data?.history_import ?? null,
    mealMinutes: data?.meal_minutes,
    loading: isLoading,
  };
};

export const useCoversAnalytics = (start: string, end: string, enabled = true) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['zenchef-covers-analytics', start, end],
    queryFn: () => getCoversAnalytics(start, end),
    enabled,
  });

  return { analytics: data, loading: isLoading && enabled, isError };
};

export const useZenchefCalibration = (weeks: number, enabled = true) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['zenchef-calibration', weeks],
    queryFn: () => getZenchefCalibration(weeks),
    enabled,
  });

  return { calibration: data, loading: isLoading && enabled, isError };
};

export const useApplyZenchefCalibration = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['zenchef-apply-calibration'],
    mutationFn: (balance: ApplyCalibrationBracket[]) => applyZenchefCalibration(balance),
    onSuccess: () => {
      // The applied brackets change the planning headcount; drop cached views.
      client.invalidateQueries({ queryKey: ['zenchef-calibration'] });
      client.invalidateQueries({ queryKey: ['get-daily-turnover'] });
    },
  });

  return { applyCalibration: mutate, isSaving: isLoading };
};

export const useZenchefRooms = (enabled = true) => {
  const { data, isLoading } = useQuery({
    queryKey: ['zenchef-rooms'],
    queryFn: getZenchefRooms,
    enabled,
  });

  return { rooms: data?.rooms ?? [], sections: data?.sections ?? [], loading: isLoading && enabled };
};

export const useUpdateZenchefRooms = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['zenchef-update-rooms'],
    mutationFn: (rooms: Pick<ZenchefRoom, 'zenchef_room_id' | 'section_id'>[]) => updateZenchefRooms(rooms),
    onSuccess: () => {
      // The mapping re-attributes covers to sections.
      client.invalidateQueries({ queryKey: ['zenchef-rooms'] });
      client.invalidateQueries({ queryKey: ['zenchef-covers-analytics'] });
    },
  });

  return { saveRooms: mutate, isSavingRooms: isLoading };
};

export const useUpdateZenchefSettings = () => {
  const { mutateAsync, isLoading } = useMutation({
    mutationKey: ['zenchef-update-settings'],
    mutationFn: (mealMinutes: number) => updateZenchefSettings(mealMinutes),
    onSuccess: () => {
      // The meal duration spreads the covers: planning need and calibration change.
      client.invalidateQueries({ queryKey: ['zenchef-status'] });
      client.invalidateQueries({ queryKey: ['zenchef-calibration'] });
      client.invalidateQueries({ queryKey: ['zenchef-hourly-covers'] });
    },
  });

  return { saveSettings: mutateAsync, isSavingSettings: isLoading };
};

export const useZenchefServices = (enabled = true) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['zenchef-services'],
    queryFn: getZenchefServices,
    enabled,
    retry: false,
  });

  return { services: data, loading: isLoading && enabled, isError };
};

export const useApplyZenchefServices = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['zenchef-apply-services'],
    mutationFn: (services: ZenchefServicePeriod[]) => applyZenchefServices(services),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['zenchef-services'] });
    },
  });

  return { applyServices: mutate, isApplying: isLoading };
};

/** While the history import runs (brackets calibrated at its end), poll the set-up status. */
const SETUP_POLL_MS = 10000;

export const useZenchefSetup = (enabled = true) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['zenchef-setup'],
    queryFn: getZenchefSetup,
    enabled,
    retry: false,
    refetchInterval: (status) => (status?.calibration_pending || status?.history_import ? SETUP_POLL_MS : false),
  });

  return { setup: data, loading: isLoading && enabled, isError };
};

export const useApplyZenchefSetup = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['zenchef-apply-setup'],
    mutationFn: applyZenchefSetup,
    onSuccess: (status) => {
      client.setQueryData(['zenchef-setup'], status);
      client.invalidateQueries({ queryKey: ['zenchef-calibration'] });
      client.invalidateQueries({ queryKey: ['zenchef-hourly-covers'] });
    },
  });

  return { applySetup: mutate, isApplying: isLoading };
};

/**
 * Reload the departments and re-select the active one, after a server-side
 * change of its settings (insight unit, planning views...), so the app uses
 * them without a page refresh.
 */
export const useReloadActiveDepartment = () => {
  const {
    state: { activeDepartment },
    dispatch,
  } = useContext(AppContext);
  const activeDepartmentId = activeDepartment?.id;

  return useCallback(() => {
    if (!activeDepartmentId) {
      return;
    }
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/departments`)
      .then((response) => {
        const departments = response.data.departments as IDepartment[];
        if (departments?.some((department) => department.id === activeDepartmentId)) {
          dispatch({ type: 'SET_DEPARTMENTS', payload: departments });
          dispatch({ type: 'SET_ACTIVE_DEPARTMENT', payload: activeDepartmentId });
        }
      })
      .catch(() => undefined);
  }, [activeDepartmentId, dispatch]);
};
