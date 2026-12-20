import { useQuery } from '@tanstack/react-query';
import { getSelfServiceForm } from '../api';

export const useSelfServiceForm = (hash?: string) => {
  const { data: config, isLoading: loading, error } = useQuery({
    queryKey: ['self-service', hash],
    queryFn: () => getSelfServiceForm(hash as string),
    enabled: !!hash,
    retry: false,
  });

  return { config, loading, error };
};
