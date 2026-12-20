import React from 'react';
import moment from 'moment';
import colors from '@/styles/colors';
import {
  getFlattenData,
  PASTEL_COLORS,
  formatPeriod,
  getPreviousPeriod,
  computeEvolution,
  arePeriodsComparable,
} from '../utils';
import { useTranslation } from 'react-i18next';
import { useFetchSmartAnalytics } from './index';
import { stringToHslColor } from '@/utils';
import { AccountLevel, DataType, DateLevel, V4ClockingOperationsResponse } from '../types';

export const useClockingOperations = (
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
  const { data, loading } = useFetchSmartAnalytics<V4ClockingOperationsResponse>(
    'clockingOperations',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4ClockingOperationsResponse>(
    'clockingOperations',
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
          acc.numberOfClockings += curr.numberOfClockings;
          acc.manualUpdates += curr.manualUpdates;
          acc.freeClockings += curr.freeClockings;
          acc.freeClockingsPercentage += curr.freeClockingsPercentage;
          return acc;
        },
        {
          numberOfClockings: 0,
          manualUpdates: 0,
          freeClockings: 0,
          freeClockingsPercentage: 0,
        },
      )
    : undefined;

  const idFieldForAccountLevel =
    accountLevel === 'account' ? 'accountId' : accountLevel === 'department' ? 'departmentId' : 'sectionId';

  const graphData = getFlattenData(data, accountLevel)?.reduce((acc, curr) => {
    const key = curr[idFieldForAccountLevel];

    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(curr[graphFieldDisplay]);
    return acc;
  }, {} as Record<string, number[]>);

  const previousGraphData = isComparable
    ? getFlattenData(previousData, accountLevel)?.reduce((acc, curr) => {
        const key = curr[idFieldForAccountLevel];
        if (!acc[key]) acc[key] = [];
        acc[key].push(curr[graphFieldDisplay]);
        return acc;
      }, {} as Record<string, number[]>)
    : undefined;
  const widgetData = data?.reduce(
    (acc, curr) => {
      acc.numberOfClockings += curr.numberOfClockings;
      acc.manualUpdates += curr.manualUpdates;
      acc.freeClockings += curr.freeClockings;
      acc.freeClockingsPercentage += curr.freeClockingsPercentage;
      return acc;
    },
    {
      numberOfClockings: 0,
      manualUpdates: 0,
      freeClockings: 0,
      freeClockingsPercentage: 0,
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

  return {
    loading,
    graphFieldOptions: [
      {
        label: t('smart-analytics.clocking-operations.fields.clockings'),
        value: 'numberOfClockings',
        tooltip: t('smart-analytics.clocking-operations.tooltips.clockings'),
      },
      {
        label: t('smart-analytics.clocking-operations.fields.manual-updates'),
        value: 'manualUpdates',
        tooltip: t('smart-analytics.clocking-operations.tooltips.manual-updates'),
      },
      {
        label: t('smart-analytics.clocking-operations.fields.free-clockings'),
        value: 'freeClockings',
        tooltip: t('smart-analytics.clocking-operations.tooltips.free-clockings'),
      },
      {
        label: t('smart-analytics.clocking-operations.fields.free-clockings-percentage'),
        value: 'freeClockingsPercentage',
        tooltip: t('smart-analytics.clocking-operations.tooltips.free-clockings-percentage'),
      },
    ],
    widgets: [
      {
        value: `${widgetData?.numberOfClockings || 0}`,
        label: t('smart-analytics.clocking-operations.widgets.clockings'),
        description: t('smart-analytics.clocking-operations.widgets.clockings-description'),
        ...computeEvolution(widgetData?.numberOfClockings ?? 0, previousTotals?.numberOfClockings ?? 0, 'up'),
      },
      {
        value: `${widgetData?.manualUpdates || 0}`,
        label: t('smart-analytics.clocking-operations.widgets.manual-updates'),
        description: t('smart-analytics.clocking-operations.widgets.manual-updates-description'),
        ...computeEvolution(widgetData?.manualUpdates ?? 0, previousTotals?.manualUpdates ?? 0, 'down'),
      },
      {
        value: `${widgetData?.freeClockings || 0}`,
        label: t('smart-analytics.clocking-operations.widgets.free-clockings'),
        description: t('smart-analytics.clocking-operations.widgets.free-clockings-description'),
        ...computeEvolution(widgetData?.freeClockings ?? 0, previousTotals?.freeClockings ?? 0, 'down'),
      },
      {
        value: `${widgetData?.freeClockingsPercentage || 0}%`,
        label: t('smart-analytics.clocking-operations.widgets.free-clockings-percentage'),
        description: t('smart-analytics.clocking-operations.widgets.free-clockings-percentage-description'),
        ...computeEvolution(
          widgetData?.freeClockingsPercentage ?? 0,
          previousTotals?.freeClockingsPercentage ?? 0,
          'down',
        ),
      },
    ],
    tableData: {
      columns: [
        {
          title: t('GLOBAL.NAME'),
          dataIndex: 'name',
          width: '250px',
          defaultSortOrder: 'descend' as const,
          sorter: (a: any, b: any) => a.id?.localeCompare(b.id),
          render: (text: string, record: any) => (
            <span>
              <span>{text}</span>
              {['department', 'section'].includes(accountLevel) && record.accountId && (
                <span style={{ color: colors.grey, fontSize: '12px', display: 'flex', marginLeft: '38px' }}>
                  {`${nameByIds[record.accountId]}${
                    accountLevel === 'section' ? ` / ${nameByIds[record.departmentId]}` : ''
                  }`}
                </span>
              )}
            </span>
          ),
        },
        {
          title: t('smart-analytics.clocking-operations.fields.clockings'),
          dataIndex: 'numberOfClockings',
          sorter: (a: any, b: any) => a.numberOfClockings - b.numberOfClockings,
        },
        {
          title: t('smart-analytics.clocking-operations.fields.manual-updates'),
          dataIndex: 'manualUpdates',
          sorter: (a: any, b: any) => a.manualUpdates - b.manualUpdates,
        },
        {
          title: t('smart-analytics.clocking-operations.fields.free-clockings'),
          dataIndex: 'freeClockings',
          sorter: (a: any, b: any) => a.freeClockings - b.freeClockings,
        },
        {
          title: t('smart-analytics.clocking-operations.fields.free-clockings-percentage'),
          dataIndex: 'freeClockingsPercentage',
          sorter: (a: any, b: any) => a.freeClockingsPercentage - b.freeClockingsPercentage,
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
      datasets: Object.keys(graphData || {}).flatMap((key, index) => {
        const color = PASTEL_COLORS[index % PASTEL_COLORS.length];
        const currentDataset = {
          label: nameByIds[key],
          data: graphData[key],
          borderColor: color,
          backgroundColor: color,
        };
        const previousValues = previousGraphData?.[key];
        if (!previousValues || previousValues.length === 0) {
          return [currentDataset];
        }
        return [
          currentDataset,
          {
            label: `${nameByIds[key]} (N-1)`,
            data: previousValues.slice(0, graphData[key].length),
            borderColor: color,
            backgroundColor: color,
            borderDash: [2, 4],
          },
        ];
      }),
    },
  };
};
