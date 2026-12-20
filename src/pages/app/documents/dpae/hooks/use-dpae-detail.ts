import { useQuery } from '@tanstack/react-query';
import { getDpaeDetail } from '../api';

import type { GetDpaeDetailResponse } from '../type';

export const useDpaeDetail = (dpaeId: string | null, enabled: boolean) => {
  const { data, isLoading } = useQuery({
    queryKey: ['dpae-detail', dpaeId],
    queryFn: (): Promise<GetDpaeDetailResponse> => getDpaeDetail(dpaeId!),
    enabled: Boolean(dpaeId) && enabled,
  });

  return {
    dpae: data?.dpae ?? null,
    isLoading,
  };
};
