import { handleError } from '@/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getComplianceSettings, sendComplianceTestEmail, updateComplianceSettings } from '../api';
import { IComplianceSettings } from '../types';

const QUERY_KEY = ['compliance-settings'];

export const useComplianceSettings = (options?: { enabled?: boolean }) => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: getComplianceSettings,
    staleTime: 30_000,
    // Allow callers (e.g. the planning header) to skip the request entirely
    // when the feature is not available on the account's pack — saves a 200ms
    // round-trip on every planning view for non-Pro accounts.
    enabled: options?.enabled ?? true,
  });
  return { settings: data ?? null, isLoading, refetch };
};

export const useSendComplianceTestEmail = () => {
  const { mutateAsync, isLoading } = useMutation<{ sent_to: string[] }, unknown, string[]>({
    mutationKey: ['send-compliance-test-email'],
    mutationFn: sendComplianceTestEmail,
    onError: (error) => handleError(error),
  });
  return { sendTest: mutateAsync, isLoading };
};

export const useUpdateComplianceSettings = () => {
  const qc = useQueryClient();
  const { mutateAsync, isLoading } = useMutation<IComplianceSettings, unknown, IComplianceSettings>({
    mutationKey: ['update-compliance-settings'],
    mutationFn: updateComplianceSettings,
    onSuccess: (data) => {
      qc.setQueryData(QUERY_KEY, data);
    },
    onError: (error) => handleError(error),
  });
  return { update: mutateAsync, isLoading };
};
