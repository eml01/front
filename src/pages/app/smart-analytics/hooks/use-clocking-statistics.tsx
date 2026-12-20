import React from 'react';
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
import { AccountLevel, DataType, DateLevel, V4ClockingStatisticsResponse } from '../types';
import { minutesToHoursAndMinutes2 } from '@/utils';

// Champs duree affiches en h:mm dans le graph (axe Y + tooltip).
const DURATION_FIELDS = new Set(['averageDurationMinutes', 'averageDurationDifferenceMinutes']);

// Moyenne ponderee par count : evite les biais quand on agrege plusieurs
// periodes ou plusieurs sous-entites avec des volumes differents.
const weightedAverage = (sumProduct: number, totalCount: number): number =>
  totalCount > 0 ? sumProduct / totalCount : 0;

export const useClockingStatistics = (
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
  const { data, loading } = useFetchSmartAnalytics<V4ClockingStatisticsResponse>(
    'clockingStatistics',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4ClockingStatisticsResponse>(
    'clockingStatistics',
    previous.startDate,
    previous.endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  const isComparable = arePeriodsComparable(data, previousData);

  const reduceTotals = (rows: V4ClockingStatisticsResponse | undefined) =>
    rows?.reduce(
      (acc, curr) => {
        const count = curr.numberOfClockings ?? 0;
        const diffCount = curr.numberOfClockingsWithShift ?? 0;
        acc.numberOfClockings += count;
        acc.numberOfClockingsWithShift += diffCount;
        acc.durationMinutesSum += (curr.averageDurationMinutes ?? 0) * count;
        acc.durationDiffMinutesSum += (curr.averageDurationDifferenceMinutes ?? 0) * diffCount;
        acc.tabletClockings += curr.tabletClockings ?? 0;
        acc.appClockings += curr.appClockings ?? 0;
        return acc;
      },
      {
        numberOfClockings: 0,
        numberOfClockingsWithShift: 0,
        durationMinutesSum: 0,
        durationDiffMinutesSum: 0,
        tabletClockings: 0,
        appClockings: 0,
      },
    );

  const widgetTotals = reduceTotals(data);
  const previousTotals = isComparable ? reduceTotals(previousData) : undefined;

  const widgetAvgDuration = weightedAverage(widgetTotals?.durationMinutesSum ?? 0, widgetTotals?.numberOfClockings ?? 0);
  const widgetAvgDurationDiff = weightedAverage(
    widgetTotals?.durationDiffMinutesSum ?? 0,
    widgetTotals?.numberOfClockingsWithShift ?? 0,
  );
  const previousAvgDuration = weightedAverage(
    previousTotals?.durationMinutesSum ?? 0,
    previousTotals?.numberOfClockings ?? 0,
  );
  const previousAvgDurationDiff = weightedAverage(
    previousTotals?.durationDiffMinutesSum ?? 0,
    previousTotals?.numberOfClockingsWithShift ?? 0,
  );

  const idFieldForAccountLevel =
    accountLevel === 'account' ? 'accountId' : accountLevel === 'department' ? 'departmentId' : 'sectionId';

  const graphData = getFlattenData(data, accountLevel)?.reduce((acc, curr) => {
    const key = curr[idFieldForAccountLevel];
    if (!acc[key]) acc[key] = [];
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

  const isDurationField = DURATION_FIELDS.has(graphFieldDisplay);
  const valueFormatter = isDurationField
    ? (v: number) => minutesToHoursAndMinutes2(Math.round(v || 0))
    : undefined;

  return {
    loading,
    graphFieldOptions: [
      {
        label: t('smart-analytics.clocking-statistics.fields.clocking'),
        value: 'numberOfClockings',
        tooltip: t('smart-analytics.clocking-statistics.tooltips.clocking'),
      },
      {
        label: t('smart-analytics.clocking-statistics.fields.duration'),
        value: 'averageDurationMinutes',
        tooltip: t('smart-analytics.clocking-statistics.tooltips.duration'),
      },
      {
        label: t('smart-analytics.clocking-statistics.fields.duration-difference'),
        value: 'averageDurationDifferenceMinutes',
        tooltip: t('smart-analytics.clocking-statistics.tooltips.duration-difference'),
      },
      {
        label: t('smart-analytics.clocking-statistics.fields.tablet-clockings'),
        value: 'tabletClockings',
        tooltip: t('smart-analytics.clocking-statistics.tooltips.tablet-clockings'),
      },
      {
        label: t('smart-analytics.clocking-statistics.fields.app-clockings'),
        value: 'appClockings',
        tooltip: t('smart-analytics.clocking-statistics.tooltips.app-clockings'),
      },
    ],
    widgets: [
      {
        value: `${widgetTotals?.numberOfClockings || 0}`,
        label: t('smart-analytics.clocking-statistics.widgets.clocking'),
        description: t('smart-analytics.clocking-statistics.widgets.clocking-description'),
        ...computeEvolution(widgetTotals?.numberOfClockings ?? 0, previousTotals?.numberOfClockings ?? 0, 'up'),
      },
      {
        value: minutesToHoursAndMinutes2(Math.round(widgetAvgDuration)),
        label: t('smart-analytics.clocking-statistics.widgets.duration'),
        description: t('smart-analytics.clocking-statistics.widgets.duration-description'),
        ...computeEvolution(widgetAvgDuration, previousAvgDuration, 'up'),
      },
      {
        value: minutesToHoursAndMinutes2(Math.round(widgetAvgDurationDiff)),
        label: t('smart-analytics.clocking-statistics.widgets.duration-difference'),
        description: t('smart-analytics.clocking-statistics.widgets.duration-difference-description'),
        tooltipTitle: t('smart-analytics.clocking-statistics.widgets.duration-difference-tooltip'),
        ...computeEvolution(widgetAvgDurationDiff, previousAvgDurationDiff, 'down'),
      },
      {
        value: `${(widgetTotals?.tabletClockings ?? 0) + (widgetTotals?.appClockings ?? 0)}`,
        label: t('smart-analytics.clocking-statistics.widgets.device-clockings'),
        description: t('smart-analytics.clocking-statistics.widgets.device-clockings-description'),
        ...computeEvolution(
          (widgetTotals?.tabletClockings ?? 0) + (widgetTotals?.appClockings ?? 0),
          (previousTotals?.tabletClockings ?? 0) + (previousTotals?.appClockings ?? 0),
          'up',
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
          title: t('smart-analytics.clocking-statistics.fields.clocking'),
          dataIndex: 'numberOfClockings',
          sorter: (a: any, b: any) => a.numberOfClockings - b.numberOfClockings,
        },
        {
          title: t('smart-analytics.clocking-statistics.fields.duration'),
          dataIndex: 'averageDurationMinutes',
          sorter: (a: any, b: any) => a.averageDurationMinutes - b.averageDurationMinutes,
          render: (text: number) => minutesToHoursAndMinutes2(Math.round(text || 0)),
        },
        {
          title: t('smart-analytics.clocking-statistics.fields.duration-difference'),
          dataIndex: 'averageDurationDifferenceMinutes',
          sorter: (a: any, b: any) =>
            (a.averageDurationDifferenceMinutes ?? 0) - (b.averageDurationDifferenceMinutes ?? 0),
          render: (text: number) => minutesToHoursAndMinutes2(Math.round(text || 0)),
        },
        {
          title: t('smart-analytics.clocking-statistics.fields.tablet-clockings'),
          dataIndex: 'tabletClockings',
          sorter: (a: any, b: any) => a.tabletClockings - b.tabletClockings,
        },
        {
          title: t('smart-analytics.clocking-statistics.fields.app-clockings'),
          dataIndex: 'appClockings',
          sorter: (a: any, b: any) => a.appClockings - b.appClockings,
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
          valueFormatter,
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
            valueFormatter,
          },
        ];
      }),
    },
  };
};
