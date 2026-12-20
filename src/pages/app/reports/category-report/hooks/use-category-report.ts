import { useQuery } from '@tanstack/react-query';
import { getCategoryReport } from '../api';
import { CategoryReportParams } from '../types';

export const useCategoryReport = (
  departmentId: string | undefined,
  params: CategoryReportParams,
  enabled = true,
) => {
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['category-report', departmentId, params],
    queryFn: () => getCategoryReport(params),
    enabled: !!departmentId && enabled,
    keepPreviousData: true,
  });

  return {
    report: data,
    isLoading: isFetching,
    isError,
    refetch,
  };
};
