import { useQuery } from '@tanstack/react-query';
import { getDpaeList } from '../api';

import type { GetDpaeListParams, GetDpaeListResponse } from '../type';

export const useDpaeList = (params?: GetDpaeListParams) => {
  const { data, isLoading } = useQuery({
    queryKey: ['dpae-list', params?.status, params?.urgency],
    queryFn: (): Promise<GetDpaeListResponse> => getDpaeList(params),
  });

  return {
    dpaeList: data?.dpae_list ?? [],
    count: data?.count ?? 0,
    isLoading
  };
};
