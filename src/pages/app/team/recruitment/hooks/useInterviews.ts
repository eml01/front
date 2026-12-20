import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import {
  cancelInterview,
  createInterview,
  downloadInterviewDocument,
  listInterviewers,
  listInterviews,
  deleteInterview,
  proposeInterview,
  resendInterviewEmail,
  rescheduleInterview,
  updateInterview,
} from '../api/interviews';
import { InterviewWritePayload, ProposeInterviewPayload } from '../types/interviews';

const KEY = 'recruitment-interviews';
const INTERVIEWERS_KEY = 'recruitment-interviewers';

export const useInterviewers = () => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [INTERVIEWERS_KEY, activeDepartmentId],
    queryFn: () => listInterviewers(activeDepartmentId as string),
    enabled: !!activeDepartmentId,
  });
};

export const useInterviews = (params: { perPage?: number; page?: number } = {}) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listInterviews(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });
};

export const useCreateInterview = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (payload: InterviewWritePayload) => createInterview(activeDepartmentId as string, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: [KEY] });
      client.invalidateQueries({ queryKey: ['recruitment-applications'] });
    },
  });
};

export const useDeleteInterview = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (interviewId: string) => deleteInterview(activeDepartmentId as string, interviewId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: [KEY] });
      client.invalidateQueries({ queryKey: ['recruitment-applications'] });
    },
  });
};

export const useResendInterviewEmail = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (interviewId: string) => resendInterviewEmail(activeDepartmentId as string, interviewId),
  });
};

export const useProposeInterview = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (payload: ProposeInterviewPayload) => proposeInterview(activeDepartmentId as string, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: [KEY] });
      client.invalidateQueries({ queryKey: ['recruitment-applications'] });
    },
  });
};

export const useUpdateInterview = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<InterviewWritePayload> }) =>
      updateInterview(activeDepartmentId as string, id, payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: [KEY] });
      client.invalidateQueries({ queryKey: ['recruitment-applications'] });
    },
  });
};

export const useRescheduleInterview = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, scheduledAt }: { id: string; scheduledAt: string }) =>
      rescheduleInterview(activeDepartmentId as string, id, scheduledAt),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: [KEY] });
      client.invalidateQueries({ queryKey: ['recruitment-applications'] });
    },
  });
};

export const useCancelInterview = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      cancelInterview(activeDepartmentId as string, id, reason),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: [KEY] });
      client.invalidateQueries({ queryKey: ['recruitment-applications'] });
    },
  });
};

export const useInterviewDocumentDownload = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (id: string) => downloadInterviewDocument(activeDepartmentId as string, id),
  });
};
