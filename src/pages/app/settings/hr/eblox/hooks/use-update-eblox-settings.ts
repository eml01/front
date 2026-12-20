import { useAppState } from '@/hooks/use-app-state';
import { client } from '@/ReactQueryProvider';
import { useMutation } from '@tanstack/react-query';
import { updateEbloxSettings } from '../api';
import { UpdateEbloxSettingsPayload } from '../types';

export const useUpdateEbloxSettings = () => {
  const { activeDepartmentId } = useAppState();
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-eblox-settings'],
    mutationFn: (payload: UpdateEbloxSettingsPayload) => updateEbloxSettings(payload),
    onSuccess: (settings) => {
      client.setQueryData(['get-eblox-settings', activeDepartmentId], settings);
    },
  });

  return {
    updateEbloxSettings: mutate,
    isLoading,
  };
};
