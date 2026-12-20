import { AccountLevel, DateLevel, Tab } from '../types';
import {
  useClockingOperations,
  useClockingStatistics,
  useEmployeeCosts,
  useHr,
  useLabourCostMix,
  useMobileAppActivity,
  usePlannedVsClocking,
  usePlanningAdherence,
  usePlanningOperations,
  useProductivity,
  useSalesForecastVsActualSales,
} from './index';

export const getSmartAnalyticsData = (
  slug: Tab,
  graphFieldDisplay: string,
  startDate: string,
  endDate: string,
  dateLevel: DateLevel,
  accountLevel: AccountLevel,
  nameByIds: Record<string, string>,
  accountIds: string[],
  departmentIds?: string[],
  sectionIds?: string[],
) => {
  switch (slug) {
    case 'planned-vs-clocking':
      return usePlannedVsClocking(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'sales-forecast-vs-actual-sales':
      return useSalesForecastVsActualSales(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'employee-costs':
      return useEmployeeCosts(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'labour-cost-mix':
      return useLabourCostMix(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'productivity':
      return useProductivity(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'planning-adherence':
      return usePlanningAdherence(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'planning-operations':
      return usePlanningOperations(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'clocking-operations':
      return useClockingOperations(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'clocking-statistics':
      return useClockingStatistics(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'mobile-app-activity':
      return useMobileAppActivity(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );

    case 'hr':
      return useHr(
        graphFieldDisplay,
        startDate,
        endDate,
        nameByIds,
        accountLevel,
        dateLevel,
        accountIds,
        departmentIds,
        sectionIds,
      );
  }
};
