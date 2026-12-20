import { useMutation, useQuery } from '@tanstack/react-query';
import { getUserSettings, updateUserSettings } from '../api';
import { useAppState } from '@/hooks/use-app-state';

export const useGetUserSettings = (settingName?: string | null) => {
  const { activeDepartmentId } = useAppState();
  const { data = {}, isLoading } = useQuery({
    queryKey: ['get-user-settings', activeDepartmentId, settingName],
    queryFn: () => getUserSettings(settingName!),
    enabled: !!settingName,
  });

  return {
    userSettings: data as Record<string, boolean>,
    isLoading,
  };
};

export const useUpdateUserSettings = (onSuccess?: () => void, onError?: (error: any) => void) => {
  const { mutate, isLoading } = useMutation({
    mutationKey: ['update-user-settings'],
    mutationFn: ({
      settingName,
      toEnable,
      toDisable,
    }: {
      settingName: string;
      toEnable: string[];
      toDisable: string[];
    }) => updateUserSettings(settingName, { enable: toEnable, disable: toDisable }),
    onSuccess,
    onError,
  });

  return {
    updateUserSettings: mutate,
    isLoading,
  };
};
