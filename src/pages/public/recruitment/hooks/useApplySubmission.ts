import { useMutation } from '@tanstack/react-query';
import { submitCaptureApplication, submitPublicApplication } from '../api';
import { ApplyData } from '../types';

export const useCaptureApplySubmission = (slug: string) => {
  return useMutation({ mutationFn: (data: ApplyData) => submitCaptureApplication(slug, data) });
};

export const useJobApplySubmission = (jobId: string, captureSlug?: string | null) => {
  return useMutation({ mutationFn: (data: ApplyData) => submitPublicApplication({ jobId, captureSlug, ...data }) });
};
