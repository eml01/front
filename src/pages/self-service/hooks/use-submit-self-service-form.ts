import { useMutation } from '@tanstack/react-query';
import { SelfServiceSubmitPayload } from '../types';
import { submitSelfServiceForm } from '../api';

export const useSubmitSelfServiceForm = (
  hash: string | undefined,
  onComplete?: () => void,
  onError?: (error: any) => void,
) => {
  const { mutate, isLoading: isSaving } = useMutation({
    mutationKey: ['submit-self-service', hash],
    mutationFn: (payload: SelfServiceSubmitPayload) => submitSelfServiceForm(hash as string, payload),
    onSuccess: () => onComplete?.(),
    onError: (error) => onError?.(error),
  });

  return { submitForm: mutate, isSaving };
};
