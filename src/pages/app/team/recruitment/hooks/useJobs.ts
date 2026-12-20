import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import {
  bulkCloseJobs,
  bulkDeleteJobs,
  bulkPublishJobs,
  closeJob,
  createJob,
  createJobTranslation,
  deleteJob,
  fetchJobDocument,
  getJob,
  listJobs,
  publishJob,
  updateJob,
} from '../api/jobs';
import { JobDocumentFormat, JobListParams, JobTranslationPayload, JobWritePayload } from '../types/jobs';
import { useCallback } from 'react';

const KEY = 'recruitment-jobs';

export const useJobs = (params: JobListParams) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listJobs(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });
};

export const useJob = (jobId?: string) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, 'detail', jobId],
    queryFn: () => getJob(activeDepartmentId as string, jobId as string),
    enabled: !!activeDepartmentId && !!jobId,
  });
};

export const useCreateJob = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (p: JobWritePayload) => createJob(activeDepartmentId as string, p),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateJob = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<JobWritePayload> }) =>
      updateJob(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCreateJobTranslation = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: JobTranslationPayload }) =>
      createJobTranslation(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteJob = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => deleteJob(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const usePublishJob = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => publishJob(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCloseJob = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => closeJob(activeDepartmentId as string, id),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useBulkPublishJobs = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (ids: string[]) => bulkPublishJobs(activeDepartmentId as string, ids),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useBulkCloseJobs = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (ids: string[]) => bulkCloseJobs(activeDepartmentId as string, ids),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useBulkDeleteJobs = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (ids: string[]) => bulkDeleteJobs(activeDepartmentId as string, ids),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

/**
 * The poster or the full job ad as a PDF file, rendered by the API in the
 * language the ad is published in.
 */
export const useJobDocumentFetcher = () => {
  const { activeDepartmentId } = useAppState();
  return useCallback(
    (jobId: string, format: JobDocumentFormat) => fetchJobDocument(activeDepartmentId as string, jobId, format),
    [activeDepartmentId],
  );
};
