import { useQuery } from '@tanstack/react-query';
import { getRandstadTalentLocations } from '../api';

export const useRandstadTalentLocations = (
  randstadTalentId: string | null | undefined,
  departmentId: string,
  enabled: boolean = true,
) => {
  const { data: locations = [], isLoading: loading } = useQuery({
    queryKey: ['get-randstad-talent-locations', randstadTalentId, departmentId],
    queryFn: () => getRandstadTalentLocations(randstadTalentId!),
    enabled: !!randstadTalentId && !!departmentId && enabled,
  });

  return { locations, loading };
};
