import { useQuery } from '@tanstack/react-query';
import { getSubscription } from '../api';

export const useSubscription = (publicUrl?: string) => {
  const { data: config, isLoading: loading, error } = useQuery({
    queryKey: ['subscription', publicUrl],
    queryFn: () => getSubscription(publicUrl as string),
    enabled: !!publicUrl,
    retry: false,
  });

  return { config, loading, error };
};
