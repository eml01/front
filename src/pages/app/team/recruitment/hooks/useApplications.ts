import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery } from '@tanstack/react-query';
import { client } from '@/ReactQueryProvider';
import {
  addCandidateNote,
  archiveApplication,
  convertToEmployee,
  createApplication,
  createPendingCollaborator,
  createReference,
  deleteCandidateNote,
  deleteReference,
  downloadApplicationDocument,
  getApplicationProfile,
  listApplications,
  moveApplicationToStage,
  markExternalInterview,
  rejectApplication,
  sendApplicationEmail,
  updateReference,
} from '../api/applications';
import {
  ApplicationListParams,
  ManualApplicationPayload,
  MoveToStagePayload,
  NotePayload,
  PendingCollaboratorPayload,
  ReferenceUpdatePayload,
  ReferenceWritePayload,
  SendEmailPayload,
} from '../types/applications';

const KEY = 'recruitment-applications';

const patchStage = (old: unknown, id: string, stageId: string): unknown => {
  if (!old || typeof old !== 'object') return old;
  const o = old as { applications?: { id: string; pipelineStageId: string }[]; id?: string; pipelineStageId?: string };
  if (Array.isArray(o.applications)) {
    return {
      ...o,
      applications: o.applications.map((a) => (a.id === id ? { ...a, pipelineStageId: stageId } : a)),
    };
  }
  if (o.id === id && 'pipelineStageId' in o) {
    return { ...o, pipelineStageId: stageId };
  }
  return o;
};

export const useApplications = (params: ApplicationListParams) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, params],
    queryFn: () => listApplications(activeDepartmentId as string, params),
    enabled: !!activeDepartmentId,
    keepPreviousData: true,
  });
};

export const useApplicationProfile = (applicationId?: string) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [KEY, activeDepartmentId, 'profile', applicationId],
    queryFn: () => getApplicationProfile(activeDepartmentId as string, applicationId as string),
    enabled: !!activeDepartmentId && !!applicationId,
  });
};

export const useCreatePendingCollaborator = () =>
  useMutation({
    mutationFn: (payload: PendingCollaboratorPayload) => createPendingCollaborator(payload),
  });

export const useDownloadDocument = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ applicationId, documentId }: { applicationId: string; documentId: string }) =>
      downloadApplicationDocument(activeDepartmentId as string, applicationId, documentId),
  });
};

export const useMoveApplication = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: MoveToStagePayload }) =>
      moveApplicationToStage(activeDepartmentId as string, id, payload),
    onMutate: async ({ id, payload }) => {
      await client.cancelQueries({ queryKey: [KEY] });
      const snapshots = client.getQueriesData({ queryKey: [KEY] });
      client.setQueriesData({ queryKey: [KEY] }, (old) => patchStage(old, id, payload.pipelineStageId));
      return { snapshots };
    },
    onError: (_e, _vars, ctx) => {
      const snapshots = (ctx as { snapshots?: [readonly unknown[], unknown][] } | undefined)?.snapshots;
      snapshots?.forEach(([key, data]) => client.setQueryData(key, data));
    },
    onSettled: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useMarkExternalInterview = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (applicationId: string) => markExternalInterview(activeDepartmentId as string, applicationId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: [KEY] });
      client.invalidateQueries({ queryKey: ['recruitment-interviews'] });
    },
  });
};

export const useRejectApplication = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, reason, notifyCandidate }: { id: string; reason?: string; notifyCandidate?: boolean }) =>
      rejectApplication(activeDepartmentId as string, id, reason, notifyCandidate),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useSendApplicationEmail = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SendEmailPayload }) =>
      sendApplicationEmail(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCreateApplication = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (payload: ManualApplicationPayload) => createApplication(activeDepartmentId as string, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useAddNote = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ candidateId, payload }: { candidateId: string; payload: NotePayload }) =>
      addCandidateNote(activeDepartmentId as string, candidateId, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteNote = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ candidateId, noteId }: { candidateId: string; noteId: string }) =>
      deleteCandidateNote(activeDepartmentId as string, candidateId, noteId),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useConvertApplication = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (applicationId: string) => convertToEmployee(activeDepartmentId as string, applicationId),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useArchiveApplication = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: (applicationId: string) => archiveApplication(activeDepartmentId as string, applicationId),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useCreateReference = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReferenceWritePayload }) =>
      createReference(activeDepartmentId as string, id, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useUpdateReference = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, referenceId, payload }: { id: string; referenceId: string; payload: ReferenceUpdatePayload }) =>
      updateReference(activeDepartmentId as string, id, referenceId, payload),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};

export const useDeleteReference = () => {
  const { activeDepartmentId } = useAppState();
  return useMutation({
    mutationFn: ({ id, referenceId }: { id: string; referenceId: string }) =>
      deleteReference(activeDepartmentId as string, id, referenceId),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  });
};
