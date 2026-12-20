import { client } from '@/ReactQueryProvider';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  copyDailyTurnover,
  forceImportOdooTurnover,
  getDailyTurnover,
  getLightspeedImportLogs,
  getOdooStatus,
  getTalanImports,
  getZeltyStatus,
  updateDailyTurnover,
} from '../api';
import { GridUnit } from '../api';
import { CopyDailyTurnoverPayload, UpdateDailyTurnoverPayload, V4DailyTurnoverResponse } from '../types';

export const useDailyTurnover = (
  startDate: string,
  endDate: string,
  sectionId: string | null,
  unit: GridUnit = 'ca',
): {
  dailyTurnover?: V4DailyTurnoverResponse;
  loading: boolean;
} => {
  const { data: dailyTurnover, isLoading: loading } = useQuery({
    queryKey: ['get-daily-turnover', startDate, endDate, sectionId, unit],
    queryFn: () => getDailyTurnover(startDate, endDate, sectionId, unit),
  });

  return {
    loading,
    dailyTurnover,
  };
};

export const useUpdateDailyTurnover = (
  startDate: string,
  endDate: string,
  sectionId: string | null,
  unit: GridUnit = 'ca',
) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-daily-turnover'],
    mutationFn: (payload: UpdateDailyTurnoverPayload) =>
      updateDailyTurnover(payload, startDate, endDate, sectionId, unit),
    onSuccess: () => client.invalidateQueries({ queryKey: ['get-daily-turnover'] }),
  });

  return {
    updateTurnover: mutate,
    isLoading,
  };
};

export const useLightspeedImportLogs = (departmentId: string | number | null, enabled = true) => {
  const { data, isLoading } = useQuery({
    queryKey: ['lightspeed-import-logs', departmentId],
    queryFn: getLightspeedImportLogs,
    enabled,
  });

  return {
    logs: data?.logs ?? [],
    installed: data?.installed ?? false,
    lastReceivedAt: data?.last_received_at ?? null,
    loading: isLoading,
  };
};

export const useOdooStatus = (departmentId: string | number | null, enabled = true) => {
  const { data, isLoading } = useQuery({
    queryKey: ['odoo-status', departmentId],
    queryFn: getOdooStatus,
    enabled,
  });

  return {
    installed: data?.installed ?? false,
    loading: isLoading,
  };
};

export const useForceImportOdooTurnover = (onSuccess?: () => void, onError?: (error: { status?: number }) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['force-import-odoo-turnover'],
    mutationFn: (date?: string) => forceImportOdooTurnover(date),
    onSuccess: () => onSuccess?.(),
    onError: (error) => onError?.(error as { status?: number }),
  });

  return {
    forceImportOdoo: mutate,
    isLoading,
  };
};

export const useZeltyStatus = (departmentId: string | number | null, enabled = true) => {
  const { data, isLoading } = useQuery({
    queryKey: ['zelty-status', departmentId],
    queryFn: getZeltyStatus,
    enabled,
  });

  return {
    installed: data?.installed ?? false,
    loading: isLoading,
  };
};

export const useTalanImports = (departmentId: string | number | null, enabled = true) => {
  const { data, isLoading } = useQuery({
    queryKey: ['talan-imports', departmentId],
    queryFn: getTalanImports,
    enabled,
  });

  return {
    imports: data ?? [],
    loading: isLoading,
  };
};

export const useCopyDailyTurnover = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['copy-daily-turnover'],
    mutationFn: (payload: CopyDailyTurnoverPayload) => copyDailyTurnover(payload),
    onSuccess: () => client.invalidateQueries({ queryKey: ['get-daily-turnover'] }),
  });

  return {
    copyTurnover: mutate,
    isLoading,
  };
};
