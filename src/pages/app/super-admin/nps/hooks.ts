import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addNpsNote,
  deleteNpsResponse,
  getNpsAssignees,
  getNpsComments,
  getNpsDetractors,
  getNpsEngagement,
  getNpsNotes,
  getNpsScore,
  getNpsScoreHistory,
  getNpsSettings,
  putNpsSettings,
  reassignNpsResponse,
  toggleNpsEnabled,
  updateNpsFollowup,
  updateNpsScore,
} from './api';
import { NpsAdminFilters, NpsSettings } from './types';

const STALE_MS = 30_000;

export const useNpsScore = (filters: NpsAdminFilters) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: ['nps-admin-score', activeDepartmentId, filters],
    queryFn: () => getNpsScore(filters),
    staleTime: STALE_MS,
  });
};

export const useNpsComments = (filters: NpsAdminFilters) => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: ['nps-admin-comments', activeDepartmentId, filters],
    queryFn: () => getNpsComments(filters),
    keepPreviousData: true,
    staleTime: STALE_MS,
  });
};

export const useNpsDetractors = (filters: NpsAdminFilters) => {
  const { activeDepartmentId } = useAppState();
  // Detractors only depends on the analytical filters (server overrides
  // category and ignores pagination), so key on those to avoid refetching
  // when paging/sorting the comments table.
  const key = {
    from: filters.from,
    to: filters.to,
    role: filters.role,
    account_id: filters.account_id,
  };
  return useQuery({
    queryKey: ['nps-admin-detractors', activeDepartmentId, key],
    queryFn: () => getNpsDetractors(filters),
    staleTime: STALE_MS,
  });
};

export const useNpsEngagement = (filters: NpsAdminFilters) => {
  const { activeDepartmentId } = useAppState();
  const key = {
    from: filters.from,
    to: filters.to,
    role: filters.role,
    account_id: filters.account_id,
  };
  return useQuery({
    queryKey: ['nps-admin-engagement', activeDepartmentId, key],
    queryFn: () => getNpsEngagement(filters),
    staleTime: STALE_MS,
  });
};

export const useNpsSettings = () => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: ['nps-admin-settings', activeDepartmentId],
    queryFn: getNpsSettings,
  });
};

export const useUpdateNpsFollowup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ responseId, status, comment }: { responseId: number; status: string; comment: string }) =>
      updateNpsFollowup(responseId, status, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nps-admin-comments'] });
      queryClient.invalidateQueries({ queryKey: ['nps-admin-detractors'] });
    },
  });
};

export const useUpdateNpsScore = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ responseId, score, reason }: { responseId: number; score: number; reason?: string }) =>
      updateNpsScore(responseId, score, reason),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['nps-admin-comments'] });
      queryClient.invalidateQueries({ queryKey: ['nps-admin-score'] });
      queryClient.invalidateQueries({ queryKey: ['nps-admin-detractors'] });
      queryClient.invalidateQueries({ queryKey: ['nps-admin-score-history', variables.responseId] });
    },
  });
};

export const useNpsScoreHistory = (responseId: number | null) => {
  return useQuery({
    queryKey: ['nps-admin-score-history', responseId],
    queryFn: () => getNpsScoreHistory(responseId as number),
    enabled: responseId !== null,
  });
};

export const useNpsAssignees = () => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: ['nps-admin-assignees', activeDepartmentId],
    queryFn: getNpsAssignees,
    staleTime: 5 * 60_000,
  });
};

export const useReassignNpsResponse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ responseId, type, id }: { responseId: number; type: 'cx' | 'sales'; id: number }) =>
      reassignNpsResponse(responseId, type, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nps-admin-comments'] });
    },
  });
};

export const useNpsNotes = (responseId: number | null) => {
  return useQuery({
    queryKey: ['nps-admin-notes', responseId],
    queryFn: () => getNpsNotes(responseId as number),
    enabled: responseId !== null,
  });
};

export const useAddNpsNote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ responseId, comment }: { responseId: number; comment: string }) => addNpsNote(responseId, comment),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['nps-admin-notes', variables.responseId] });
      queryClient.invalidateQueries({ queryKey: ['nps-admin-comments'] });
    },
  });
};

export const useUpdateNpsSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settings: Partial<NpsSettings>) => putNpsSettings(settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nps-admin-settings'] });
      queryClient.invalidateQueries({ queryKey: ['nps-admin-score'] });
    },
  });
};

export const useDeleteNpsResponse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) => deleteNpsResponse(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nps-admin-comments'] });
      queryClient.invalidateQueries({ queryKey: ['nps-admin-score'] });
      queryClient.invalidateQueries({ queryKey: ['nps-admin-detractors'] });
    },
  });
};

export const useToggleNpsEnabled = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => toggleNpsEnabled(enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nps-admin-settings'] });
    },
  });
};
