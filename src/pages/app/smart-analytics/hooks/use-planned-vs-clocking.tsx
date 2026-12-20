import React from 'react';
import moment from 'moment';
import colors from '@/styles/colors';
import { getFlattenData, formatPeriod, getPreviousPeriod, computeEvolution, arePeriodsComparable } from '../utils';
import { useTranslation } from 'react-i18next';
import { useFetchSmartAnalytics } from './index';
import { formatPrice, minutesToHoursAndMinutes2 } from '@/utils';
import { AccountLevel, DataType, DateLevel, V4PlannedVsClockingResponse } from '../types';

export const usePlannedVsClocking = (
  graphFieldDisplay: string,
  startDate: string,
  endDate: string,
  nameByIds: Record<string, string>,
  accountLevel: AccountLevel,
  dateLevel: DateLevel,
  accountIds: string[],
  departmentIds?: string[],
  sectionIds?: string[],
): DataType => {
  const { t } = useTranslation();
  const { data, loading } = useFetchSmartAnalytics<V4PlannedVsClockingResponse>(
    'planningVsClocking',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4PlannedVsClockingResponse>(
    'planningVsClocking',
    previous.startDate,
    previous.endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  const isComparable = arePeriodsComparable(data, previousData);

  const previousTotals = isComparable
    ? previousData?.reduce(
        (acc, curr) => {
          acc.plannedHours += curr.plannedHours;
          acc.clockingHours += curr.clockingHours;
          acc.overtimeHours += curr.overtimeHours;
          acc.labourCost += curr.labourCost;
          return acc;
        },
        {
          plannedHours: 0,
          clockingHours: 0,
          overtimeHours: 0,
          labourCost: 0,
        },
      )
    : undefined;

  const idFieldForAccountLevel =
    accountLevel === 'account' ? 'accountId' : accountLevel === 'department' ? 'departmentId' : 'sectionId';

  const widgetData = data?.reduce(
    (acc, curr) => {
      acc.plannedHours += curr.plannedHours;
      acc.clockingHours += curr.clockingHours;
      acc.overtimeHours += curr.overtimeHours;
      acc.labourCost += curr.labourCost;
      return acc;
    },
    {
      plannedHours: 0,
      clockingHours: 0,
      overtimeHours: 0,
      labourCost: 0,
    },
  );

  const dateFormatForTableByDateLevel: { [key in DateLevel]: string } = {
    date: 'D MMM YYYY',
    week: `[${t('GLOBAL.WEEK_SHORT')}]WW, D MMM YYYY`,
    month: 'MMMM, YYYY',
    year: 'YYYY',
  };

  const dateFormatForGraphByDateLevel: { [key in DateLevel]: string } = {
    date: 'D MMM YYYY',
    week: 'D MMM YYYY',
    month: 'MMM YYYY',
    year: 'YYYY',
  };

  const allChildren = data ? data.flatMap((d) => getFlattenData([d], accountLevel)) : [];
  const hasMultipleAccounts = new Set(allChildren.map((c) => c.accountId)).size > 1;
  const hasMultipleDepartments = new Set(allChildren.map((c) => c.departmentId)).size > 1;

  return {
    loading,
    widgets: [
      {
        value: minutesToHoursAndMinutes2((widgetData?.plannedHours || 0) * 60),
        label: t('smart-analytics.planning-vs-clocking.widgets.planned'),
        description: t('smart-analytics.planning-vs-clocking.widgets.planned-description'),
        ...computeEvolution(widgetData?.plannedHours ?? 0, previousTotals?.plannedHours ?? 0, 'up'),
      },
      {
        value: minutesToHoursAndMinutes2((widgetData?.clockingHours || 0) * 60),
        label: t('smart-analytics.planning-vs-clocking.widgets.clocking'),
        description: t('smart-analytics.planning-vs-clocking.widgets.clocking-description'),
        ...computeEvolution(widgetData?.clockingHours ?? 0, previousTotals?.clockingHours ?? 0, 'up'),
      },
      {
        value: minutesToHoursAndMinutes2((widgetData?.overtimeHours || 0) * 60),
        label: t('smart-analytics.planning-vs-clocking.widgets.overtime'),
        description: t('smart-analytics.planning-vs-clocking.widgets.overtime-description'),
        ...computeEvolution(widgetData?.overtimeHours ?? 0, previousTotals?.overtimeHours ?? 0, 'down'),
      },
      {
        value: formatPrice(widgetData?.labourCost || 0, undefined, 0),
        label: t('smart-analytics.planning-vs-clocking.widgets.labour'),
        description: t('smart-analytics.planning-vs-clocking.widgets.labour-description'),
        ...computeEvolution(widgetData?.labourCost ?? 0, previousTotals?.labourCost ?? 0, 'down'),
      },
    ],
    tableData: {
      columns: [
        {
          title: t('GLOBAL.PERIOD'),
          dataIndex: 'name',
          width: '250px',
          defaultSortOrder: 'descend' as const,
          sorter: (a: any, b: any) => (a.id ?? '').localeCompare(b.id ?? ''),
          render: (text: string, record: any) => {
            const accountPart = hasMultipleAccounts ? nameByIds[record.accountId] : '';
            const departmentPart =
              accountLevel === 'section' && hasMultipleDepartments ? nameByIds[record.departmentId] : '';
            const subtitle = [accountPart, departmentPart].filter(Boolean).join(' / ');

            return (
              <span>
                <span>{text}</span>
                {subtitle && record.accountId && (
                  <span style={{ color: colors.grey, fontSize: '12px', display: 'flex', marginLeft: '38px' }}>
                    {subtitle}
                  </span>
                )}
              </span>
            );
          },
        },
        {
          title: t('smart-analytics.planning-vs-clocking.fields.planned'),
          dataIndex: 'plannedHours',
          sorter: (a: any, b: any) => a.plannedHours - b.plannedHours,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.planning-vs-clocking.fields.clocking'),
          dataIndex: 'clockingHours',
          sorter: (a: any, b: any) => a.clockingHours - b.clockingHours,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.planning-vs-clocking.fields.difference'),
          dataIndex: 'overtimeHours',
          sorter: (a: any, b: any) => a.overtimeHours - b.overtimeHours,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.planning-vs-clocking.fields.difference-percentage'),
          dataIndex: 'differencePercentage',
          sorter: (a: any, b: any) => a.differencePercentage - b.differencePercentage,
          render: (text: number) => `${text}%`,
        },
      ],
      data: data?.map((d) => ({
        ...d,
        id: d.period,
        name: formatPeriod(d.period, dateLevel, dateFormatForTableByDateLevel[dateLevel]),
        children: getFlattenData([d], accountLevel).map((fd) => ({
          ...fd,
          id: `${d.period}_${fd.accountId}_${fd.departmentId}_${fd.sectionId}`,
          name: nameByIds[fd[idFieldForAccountLevel]],
        })),
      })),
    },
    graphData: {
      labels: data?.map((d) => formatPeriod(d.period, dateLevel, dateFormatForGraphByDateLevel[dateLevel])),
      datasets: [
        {
          label: t('smart-analytics.planning-vs-clocking.fields.planned'),
          data: data?.map((d) => d.plannedHours),
          borderColor: '#6366F1',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          yAxisID: 'y',
          tooltipSuffix: t('GLOBAL.HOUR_UNIT'),
        },
        {
          label: t('smart-analytics.planning-vs-clocking.fields.clocking'),
          data: data?.map((d) => d.clockingHours),
          borderColor: '#10B981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          yAxisID: 'y',
          tooltipSuffix: t('GLOBAL.HOUR_UNIT'),
        },
        {
          label: t('smart-analytics.planning-vs-clocking.fields.difference'),
          data: data?.map((d) => d.overtimeHours),
          borderColor: '#F59E0B',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          borderDash: [5, 5],
          yAxisID: 'y1',
          tooltipSuffix: t('GLOBAL.HOUR_UNIT'),
        },
        ...(isComparable && previousData && previousData.length > 0
          ? [
              {
                label: `${t('smart-analytics.planning-vs-clocking.fields.planned')} (N-1)`,
                data: previousData.slice(0, data?.length || 0).map((d) => d.plannedHours),
                borderColor: '#6366F1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderDash: [2, 4],
                yAxisID: 'y',
                tooltipSuffix: t('GLOBAL.HOUR_UNIT'),
              },
              {
                label: `${t('smart-analytics.planning-vs-clocking.fields.clocking')} (N-1)`,
                data: previousData.slice(0, data?.length || 0).map((d) => d.clockingHours),
                borderColor: '#10B981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                borderDash: [2, 4],
                yAxisID: 'y',
                tooltipSuffix: t('GLOBAL.HOUR_UNIT'),
              },
              {
                label: `${t('smart-analytics.planning-vs-clocking.fields.difference')} (N-1)`,
                data: previousData.slice(0, data?.length || 0).map((d) => d.overtimeHours),
                borderColor: '#F59E0B',
                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                borderDash: [2, 4],
                yAxisID: 'y1',
                tooltipSuffix: t('GLOBAL.HOUR_UNIT'),
              },
            ]
          : []),
      ],
    },
  };
};
