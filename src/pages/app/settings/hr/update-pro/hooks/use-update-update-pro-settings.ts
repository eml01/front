import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UpdateUpdateProSettingsPayload } from '../types';
import { updateUpdateProSettings } from '../api';

export const useUpdateUpdateProSettings = () => {
  const queryClient = useQueryClient();
  const { mutateAsync, isLoading } = useMutation({
    mutationKey: ['update-update-pro-settings'],
    mutationFn: (payload: UpdateUpdateProSettingsPayload) => updateUpdateProSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['get-update-pro-settings'] });
    },
  });

  return {
    updateUpdateProSettings: mutateAsync,
    isLoading,
  };
};
