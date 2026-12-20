import { useQuery } from '@tanstack/react-query';
import { getRandstadTalents } from '../api';

type UseRandstadTalentsParams = {
  departmentId: string;
  locationId?: string;
  search?: string;
  page?: number;
  perPage?: number;
  enabled?: boolean;
};

export const useRandstadTalents = ({
  departmentId,
  locationId,
  search,
  page = 1,
  perPage = 25,
  enabled = true,
}: UseRandstadTalentsParams) => {
  const { data, isFetching: loading } = useQuery({
    queryKey: ['get-randstad-talents', departmentId, locationId, search, page, perPage],
    queryFn: () => getRandstadTalents({ locationId, search, page, perPage }),
    enabled: !!departmentId && enabled,
    keepPreviousData: true,
  });

  return {
    talents: data?.data ?? [],
    total: data?.meta?.total ?? 0,
    loading,
  };
};
