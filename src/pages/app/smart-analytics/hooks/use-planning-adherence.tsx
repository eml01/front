import React from 'react';
import moment from 'moment';
import colors from '@/styles/colors';
import { minutesToHoursAndMinutes2 } from '@/utils';
import { useTranslation } from 'react-i18next';
import { useFetchSmartAnalytics } from './index';
import {
  getFlattenData,
  PASTEL_COLORS,
  formatPeriod,
  getPreviousPeriod,
  computeEvolution,
  arePeriodsComparable,
} from '../utils';
import { AccountLevel, DataType, DateLevel, V4PlanningAdherenceResponse } from '../types';

export const usePlanningAdherence = (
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
  const { data, loading } = useFetchSmartAnalytics<V4PlanningAdherenceResponse>(
    'planningAdherence',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4PlanningAdherenceResponse>(
    'planningAdherence',
    previous.startDate,
    previous.endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  const isComparable = arePeriodsComparable(data, previousData);

  // Moyenne ponderee par numberOfShifts : sommer des % par periode est faux
  // (ex 10 semaines a ~70% donnerait 700%). On reconstruit la moyenne globale
  // pondéree par le volume de shifts de chaque periode.
  const computeWeightedAccuracy = (rows?: V4PlanningAdherenceResponse): number => {
    if (!rows || rows.length === 0) return 0;
    const totalShifts = rows.reduce((sum, r) => sum + (r.numberOfShifts || 0), 0);
    if (totalShifts === 0) return 0;
    const weighted = rows.reduce((sum, r) => sum + (r.accuracyPercentage || 0) * (r.numberOfShifts || 0), 0);
    return weighted / totalShifts;
  };

  const previousTotals = isComparable
    ? previousData?.reduce(
        (acc, curr) => {
          acc.numberOfShifts += curr.numberOfShifts;
          acc.numberOfChangeRequests += curr.numberOfChangeRequests;
          acc.numberOfSwaps += curr.numberOfSwaps;
          return acc;
        },
        {
          numberOfShifts: 0,
          numberOfChangeRequests: 0,
          numberOfSwaps: 0,
        },
      )
    : undefined;
  const previousAccuracy = isComparable ? computeWeightedAccuracy(previousData) : 0;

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
      acc.numberOfShifts += curr.numberOfShifts;
      acc.numberOfChangeRequests += curr.numberOfChangeRequests;
      acc.numberOfSwaps += curr.numberOfSwaps;
      return acc;
    },
    {
      numberOfShifts: 0,
      numberOfChangeRequests: 0,
      numberOfSwaps: 0,
    },
  );
  const accuracyAverage = computeWeightedAccuracy(data);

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
        label: t('smart-analytics.planning-adherence.fields.number-of-shifts'),
        value: 'numberOfShifts',
      },
      {
        label: t('smart-analytics.planning-adherence.fields.number-of-modifications'),
        value: 'numberOfModifications',
      },
      {
        label: t('smart-analytics.planning-adherence.fields.modifications-under-24h'),
        value: 'modificationsUnder24h',
      },
      {
        label: t('smart-analytics.planning-adherence.fields.modifications-under-48h'),
        value: 'modifications24To48h',
      },
      {
        label: t('smart-analytics.planning-adherence.fields.average-modification-delay-hours'),
        value: 'averageModificationDelayHours',
      },
      {
        label: t('smart-analytics.planning-adherence.fields.accuracy-percentage'),
        value: 'accuracyPercentage',
      },
      {
        label: t('smart-analytics.planning-adherence.fields.number-of-swaps'),
        value: 'numberOfSwaps',
      },
      {
        label: t('smart-analytics.planning-adherence.fields.number-of-change-requests'),
        value: 'numberOfChangeRequests',
      },
    ],
    widgets: [
      {
        value: `${widgetData?.numberOfShifts || 0}`,
        label: t('smart-analytics.planning-adherence.widgets.number-of-shifts'),
        description: t('smart-analytics.planning-adherence.widgets.number-of-shifts-description'),
        ...computeEvolution(widgetData?.numberOfShifts ?? 0, previousTotals?.numberOfShifts ?? 0, 'up'),
      },
      {
        value: `${Math.round(accuracyAverage * 100) / 100}%`,
        label: t('smart-analytics.planning-adherence.widgets.accuracy-percentage'),
        description: t('smart-analytics.planning-adherence.widgets.accuracy-percentage-description'),
        tooltipTitle: t('smart-analytics.planning-adherence.widgets.accuracy-percentage-tooltip'),
        ...computeEvolution(accuracyAverage, previousAccuracy, 'up'),
      },
      {
        value: `${widgetData?.numberOfChangeRequests || 0}`,
        label: t('smart-analytics.planning-adherence.widgets.number-of-change-requests'),
        description: t('smart-analytics.planning-adherence.widgets.number-of-change-requests-description'),
        ...computeEvolution(
          widgetData?.numberOfChangeRequests ?? 0,
          previousTotals?.numberOfChangeRequests ?? 0,
          'down',
        ),
      },
      {
        value: `${widgetData?.numberOfSwaps || 0}`,
        label: t('smart-analytics.planning-adherence.widgets.number-of-swaps'),
        description: t('smart-analytics.planning-adherence.widgets.number-of-swaps-description'),
        ...computeEvolution(widgetData?.numberOfSwaps ?? 0, previousTotals?.numberOfSwaps ?? 0, 'down'),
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
          title: t('smart-analytics.planning-adherence.fields.number-of-shifts'),
          dataIndex: 'numberOfShifts',
          sorter: (a: any, b: any) => a.numberOfShifts - b.numberOfShifts,
        },
        {
          title: t('smart-analytics.planning-adherence.fields.number-of-modifications'),
          dataIndex: 'numberOfModifications',
          sorter: (a: any, b: any) => a.numberOfModifications - b.numberOfModifications,
        },
        {
          title: t('smart-analytics.planning-adherence.fields.accuracy-percentage'),
          dataIndex: 'accuracyPercentage',
          sorter: (a: any, b: any) => a.accuracyPercentage - b.accuracyPercentage,
          render: (text: number) => `${text}%`,
        },
        {
          title: t('smart-analytics.planning-adherence.fields.number-of-swaps'),
          dataIndex: 'numberOfSwaps',
          sorter: (a: any, b: any) => a.numberOfSwaps - b.numberOfSwaps,
        },
        {
          title: t('smart-analytics.planning-adherence.fields.number-of-change-requests'),
          dataIndex: 'numberOfChangeRequests',
          sorter: (a: any, b: any) => a.numberOfChangeRequests - b.numberOfChangeRequests,
        },
        {
          title: t('smart-analytics.planning-adherence.fields.average-modification-delay-hours'),
          dataIndex: 'averageModificationDelayHours',
          sorter: (a: any, b: any) => a.averageModificationDelayHours - b.averageModificationDelayHours,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.planning-adherence.fields.modifications-under-24h'),
          dataIndex: 'modificationsUnder24h',
          sorter: (a: any, b: any) => a.modificationsUnder24h - b.modificationsUnder24h,
        },
        {
          title: t('smart-analytics.planning-adherence.fields.modifications-under-48h'),
          dataIndex: 'modifications24To48h',
          sorter: (a: any, b: any) => a.modifications24To48h - b.modifications24To48h,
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
