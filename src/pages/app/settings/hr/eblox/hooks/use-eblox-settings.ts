import { useAppState } from '@/hooks/use-app-state';
import { useQuery } from '@tanstack/react-query';
import { getEbloxSettings } from '../api';

export const useEbloxSettings = () => {
  const { activeDepartmentId } = useAppState();
  const { data, isLoading } = useQuery({
    queryKey: ['get-eblox-settings', activeDepartmentId],
    queryFn: () => getEbloxSettings(),
  });

  return {
    settings: data,
    isLoading,
  };
};
