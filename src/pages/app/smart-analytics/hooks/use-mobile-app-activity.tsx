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
import { stringToHslColor } from '@/utils';
import { useTranslation } from 'react-i18next';
import { useFetchSmartAnalytics } from './index';
import { AccountLevel, DataType, DateLevel, V4MobileAppActivityResponse } from '../types';

export const useMobileAppActivity = (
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
  const { data, loading } = useFetchSmartAnalytics<V4MobileAppActivityResponse>(
    'mobileApp',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4MobileAppActivityResponse>(
    'mobileApp',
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
          acc.totalAppInstalled += curr.totalAppInstalled;
          acc.percentageAppInstalled += curr.percentageAppInstalled;
          acc.totalClockIns += curr.totalClockIns;
          acc.totalClockOuts += curr.totalClockOuts;
          return acc;
        },
        {
          totalAppInstalled: 0,
          percentageAppInstalled: 0,
          totalClockIns: 0,
          totalClockOuts: 0,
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
      acc.totalAppInstalled += curr.totalAppInstalled;
      acc.percentageAppInstalled += curr.percentageAppInstalled;
      acc.totalClockIns += curr.totalClockIns;
      acc.totalClockOuts += curr.totalClockOuts;
      return acc;
    },
    {
      totalAppInstalled: 0,
      percentageAppInstalled: 0,
      totalClockIns: 0,
      totalClockOuts: 0,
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
    widgets: [
      {
        value: `${widgetData?.totalAppInstalled || 0}`,
        label: t('smart-analytics.mobile-app-activity.widgets.app-installed'),
        description: t('smart-analytics.mobile-app-activity.widgets.app-installed-description'),
        ...computeEvolution(widgetData?.totalAppInstalled ?? 0, previousTotals?.totalAppInstalled ?? 0, 'up'),
      },
      {
        value: `${widgetData?.percentageAppInstalled || 0}%`,
        label: t('smart-analytics.mobile-app-activity.widgets.app-installed-percentage'),
        description: t('smart-analytics.mobile-app-activity.widgets.app-installed-percentage-description'),
        ...computeEvolution(
          widgetData?.percentageAppInstalled ?? 0,
          previousTotals?.percentageAppInstalled ?? 0,
          'up',
        ),
      },
      {
        value: `${widgetData?.totalClockIns || 0}`,
        label: t('smart-analytics.mobile-app-activity.widgets.clock-ins'),
        description: t('smart-analytics.mobile-app-activity.widgets.clock-ins-description'),
        ...computeEvolution(widgetData?.totalClockIns ?? 0, previousTotals?.totalClockIns ?? 0, 'up'),
      },
      {
        value: `${widgetData?.totalClockOuts || 0}`,
        label: t('smart-analytics.mobile-app-activity.widgets.clock-outs'),
        description: t('smart-analytics.mobile-app-activity.widgets.clock-outs-description'),
        ...computeEvolution(widgetData?.totalClockOuts ?? 0, previousTotals?.totalClockOuts ?? 0, 'up'),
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
          title: t('smart-analytics.mobile-app-activity.fields.total-app-installed'),
          dataIndex: 'totalAppInstalled',
          sorter: (a: any, b: any) => a.totalAppInstalled - b.totalAppInstalled,
        },
        {
          title: t('smart-analytics.mobile-app-activity.fields.percentage-app-installed'),
          dataIndex: 'percentageAppInstalled',
          sorter: (a: any, b: any) => a.percentageAppInstalled - b.percentageAppInstalled,
          render: (text: number) => `${text}%`,
        },
        {
          title: t('smart-analytics.mobile-app-activity.fields.number-of-logins'),
          dataIndex: 'numberOfLogins',
          sorter: (a: any, b: any) => a.numberOfLogins - b.numberOfLogins,
        },
        {
          title: t('smart-analytics.mobile-app-activity.fields.android-users'),
          dataIndex: 'totalAndroidUsers',
          sorter: (a: any, b: any) => a.totalAndroidUsers - b.totalAndroidUsers,
        },
        {
          title: t('smart-analytics.mobile-app-activity.fields.ios-users'),
          dataIndex: 'totalIosUsers',
          sorter: (a: any, b: any) => a.totalIosUsers - b.totalIosUsers,
        },
        {
          title: t('smart-analytics.mobile-app-activity.fields.unavailabilities-created'),
          dataIndex: 'totalUnavailabilitiesCreated',
          sorter: (a: any, b: any) => a.totalUnavailabilitiesCreated - b.totalUnavailabilitiesCreated,
        },
        {
          title: t('smart-analytics.mobile-app-activity.fields.clock-ins'),
          dataIndex: 'totalClockIns',
          sorter: (a: any, b: any) => a.totalClockIns - b.totalClockIns,
        },
        {
          title: t('smart-analytics.mobile-app-activity.fields.clock-outs'),
          dataIndex: 'totalClockOuts',
          sorter: (a: any, b: any) => a.totalClockOuts - b.totalClockOuts,
        },
        {
          title: t('smart-analytics.mobile-app-activity.fields.visits'),
          dataIndex: 'totalVisits',
          sorter: (a: any, b: any) => a.totalVisits - b.totalVisits,
        },
        {
          title: t('smart-analytics.mobile-app-activity.fields.free-shifts-booked'),
          dataIndex: 'totalFreeShiftsBooked',
          sorter: (a: any, b: any) => a.totalFreeShiftsBooked - b.totalFreeShiftsBooked,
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
