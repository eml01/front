import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import { useCallback } from 'react';
import {
  createCapturePoint,
  deleteCapturePoint,
  fetchCapturePointQr,
  listCapturePoints,
  toggleCapturePoint,
  updateCapturePoint,
} from '../api/capturePoints';
import {
  CapturePointCreatePayload,
  CapturePointListParams,
  CapturePointUpdatePayload,
} from '../types/capturePoints';

const KEY = 'recruitment-capture-points';

export const useCapturePoints = (params: CapturePointListParams) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listCapturePoints(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });
};

export const useCreateCapturePoint = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (payload: CapturePointCreatePayload) => createCapturePoint(activeDepartmentId as string, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateCapturePoint = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CapturePointUpdatePayload }) =>
      updateCapturePoint(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteCapturePoint = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deleteCapturePoint(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useToggleCapturePoint = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => toggleCapturePoint(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useQrFetcher = () => {
  const { activeDepartmentId } = useAppState();
  return useCallback(
    (id: string, format: 'svg' | 'png') => fetchCapturePointQr(activeDepartmentId as string, id, format),
    [activeDepartmentId],
  );
};
