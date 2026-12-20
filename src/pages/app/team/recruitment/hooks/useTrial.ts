import { useAppState } from '@/hooks/use-app-state';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelTrial,
  getTrialSettings,
  proposeTrial,
  ProposeTrialPayload,
  translateTrialContract,
  TrialSettings,
  updateTrialContractTranslation,
  updateTrialSettings,
} from '../api/trial';

const SETTINGS_KEY = 'recruitment-trial-settings';
const APPLICATIONS_KEY = 'recruitment-applications';

export const useTrialSettings = () => {
  const { activeDepartmentId } = useAppState();
  return useQuery({
    queryKey: [SETTINGS_KEY, activeDepartmentId],
    queryFn: () => getTrialSettings(activeDepartmentId as string),
    enabled: !!activeDepartmentId,
  });
};

export const useUpdateTrialSettings = () => {
  const { activeDepartmentId } = useAppState();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<TrialSettings>) => updateTrialSettings(activeDepartmentId as string, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SETTINGS_KEY] }),
  });
};

export const useTranslateTrialContract = () => {
  const { activeDepartmentId } = useAppState();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (targetLanguageIds: string[]) =>
      translateTrialContract(activeDepartmentId as string, targetLanguageIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SETTINGS_KEY] }),
  });
};

export const useUpdateTrialContractTranslation = () => {
  const { activeDepartmentId } = useAppState();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { languageId: string; contractTemplate: string | null }) =>
      updateTrialContractTranslation(activeDepartmentId as string, vars.languageId, vars.contractTemplate),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SETTINGS_KEY] }),
  });
};

export const useProposeTrial = () => {
  const { activeDepartmentId } = useAppState();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ applicationId, payload }: { applicationId: string; payload: ProposeTrialPayload }) =>
      proposeTrial(activeDepartmentId as string, applicationId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [APPLICATIONS_KEY] }),
  });
};

export const useCancelTrial = () => {
  const { activeDepartmentId } = useAppState();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ applicationId, trialId }: { applicationId: string; trialId: string }) =>
      cancelTrial(activeDepartmentId as string, applicationId, trialId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [APPLICATIONS_KEY] }),
  });
};
