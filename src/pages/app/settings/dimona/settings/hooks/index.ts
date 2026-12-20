import { client } from '@/ReactQueryProvider';
import { handleError } from '@/utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  getDimonaVerificationSettings,
  sendDimonaVerificationTestEmail,
  updateDimonaVerificationSettings,
} from '../api';
import {
  IDimonaVerificationSettings,
  IDimonaVerificationSettingsPayload,
  IDimonaVerificationTestEmailResult,
} from '../types';

const QUERY_KEY = ['dimona-verification-settings'];

export const useDimonaVerificationSettings = (options?: { enabled?: boolean }) => {
  const { data, isLoading, refetch, error } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: getDimonaVerificationSettings,
    staleTime: 30_000,
    enabled: options?.enabled ?? true,
    /**
     * The marketplace app alone is not enough to file a Dimona: the API also wants a
     * complete, active ONSS connection, and answers 403 without one. That is a settled
     * answer, not a hiccup, so it must not be retried three times over.
     */
    retry: false,
  });

  return {
    settings: data ?? null,
    isLoading,
    refetch,
    /** No usable Dimona connection: there is nothing to configure on this establishment. */
    isForbidden: (error as { status?: number } | null)?.status === 403,
  };
};

export const useUpdateDimonaVerificationSettings = (onSaved?: () => void) => {
  const { mutate, isLoading } = useMutation<
    IDimonaVerificationSettings,
    unknown,
    IDimonaVerificationSettingsPayload
  >({
    mutationKey: ['update-dimona-verification-settings'],
    mutationFn: updateDimonaVerificationSettings,
    onSuccess: (data) => {
      client.setQueryData(QUERY_KEY, data);
      onSaved?.();
    },
    onError: (error) => handleError(error),
  });

  return { update: mutate, isLoading };
};

export const useSendDimonaVerificationTestEmail = (onSent?: (sentTo: string[]) => void) => {
  const { mutate, isLoading } = useMutation<IDimonaVerificationTestEmailResult, unknown, string[]>({
    mutationKey: ['send-dimona-verification-test-email'],
    mutationFn: sendDimonaVerificationTestEmail,
    onSuccess: (result) => onSent?.(result.sentTo),
    onError: (error) => handleError(error),
  });

  return { sendTest: mutate, isLoading };
};
