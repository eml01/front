import { useQuery } from '@tanstack/react-query';
import { getRandstadLocations } from '../api';

export const useRandstadLocations = (departmentId: string, enabled: boolean = true) => {
  const { data: locations = [], isLoading: loading } = useQuery({
    queryKey: ['get-randstad-locations', departmentId],
    queryFn: () => getRandstadLocations(),
    enabled: !!departmentId && enabled,
  });

  return { locations, loading };
};
