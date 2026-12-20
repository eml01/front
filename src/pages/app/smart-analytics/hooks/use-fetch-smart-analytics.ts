import moment from 'moment';
import { useQuery } from '@tanstack/react-query';
import { DateLevel } from '@/pages/app/smart-analytics/types';
import { getSmartAnalytics } from '@/pages/app/smart-analytics/api';

const isPeriodCompleted = (period: string, dateLevel: DateLevel): boolean => {
  const today = moment();
  if (dateLevel === 'date') return moment(period, 'YYYY-MM-DD').endOf('day').isBefore(today);
  if (dateLevel === 'week') return moment(period, 'GGGG-[W]WW').endOf('isoWeek').isBefore(today);
  if (dateLevel === 'month') return moment(period, 'YYYY-MM').endOf('month').isBefore(today);
  if (dateLevel === 'year') return moment(period, 'YYYY').endOf('year').isBefore(today);
  return true;
};

const filterCompletedPeriods = <T>(data: T, dateLevel: DateLevel): T => {
  if (!Array.isArray(data)) return data;
  return data.filter((row: any) => !row?.period || isPeriodCompleted(row.period, dateLevel)) as T;
};

export const useFetchSmartAnalytics = <T>(
  slug: string,
  startDate: string,
  endDate: string,
  groupBy: DateLevel,
  accountIds: string[],
  departmentIds?: string[],
  sectionIds?: string[],
): {
  data: T;
  loading: boolean;
} => {
  const { data, isLoading } = useQuery({
    queryKey: [slug, startDate, endDate, groupBy, accountIds, departmentIds, sectionIds],
    queryFn: () => getSmartAnalytics<T>(slug, startDate, endDate, groupBy, accountIds, departmentIds, sectionIds),
    enabled: accountIds.length > 0 && !!startDate && !!endDate,
  });

  return {
    data: filterCompletedPeriods(data as T, groupBy),
    loading: isLoading,
  };
};