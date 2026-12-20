import { client } from '@/ReactQueryProvider';
import { updateAcertaSettings } from '../api';
import { useMutation } from '@tanstack/react-query';
import { UpdateAcertaSettingsPayload } from '../types';

export const useUpdateAcertaSettings = () => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-acerta-settings'],
    mutationFn: (payload: UpdateAcertaSettingsPayload) => updateAcertaSettings(payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['get-acerta-settings'] });
    },
  });

  return {
    updateAcertaSettings: mutate,
    isLoading,
  };
};
