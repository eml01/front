import { handleError } from '@/utils';
import { useMutation } from '@tanstack/react-query';
import { generateAutoScheduleModels } from '../api';

type GenerateAutoScheduleModelsPayload = {
  userRecordId: string;
  departmentId: string;
};

export const useGenerateAutoScheduleModels = (onSuccess: () => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['generate-auto-schedule-models'],
    mutationFn: ({ userRecordId, departmentId }: GenerateAutoScheduleModelsPayload) =>
      generateAutoScheduleModels(userRecordId, departmentId),
    onSuccess,
    onError: (err) => handleError(err),
  });

  return {
    generateAutoScheduleModels: mutate,
    isLoading,
  };
};
