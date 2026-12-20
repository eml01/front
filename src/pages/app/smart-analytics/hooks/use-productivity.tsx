import React from 'react';
import moment from 'moment';
import colors from '@/styles/colors';
import { useTranslation } from 'react-i18next';
import { useFetchSmartAnalytics } from './index';
import { formatPrice, minutesToHoursAndMinutes2 } from '@/utils';
import {
  getFlattenData,
  getSeriesByEntity,
  COMPARISON_GRAPH_FIELDS,
  SALARY_COST_COMPARISON_FIELD,
  PASTEL_COLORS,
  formatPeriod,
  getPreviousPeriod,
  computeEvolution,
  arePeriodsComparable,
} from '../utils';
import { AccountLevel, DataType, DateLevel, V4ProductivityResponse } from '../types';

export const useProductivity = (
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
  const { data, loading } = useFetchSmartAnalytics<V4ProductivityResponse>(
    'productivity',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4ProductivityResponse>(
    'productivity',
    previous.startDate,
    previous.endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Si la periode precedente n'a pas assez de records pour etre comparable,
  // on n'affiche pas l'evolution (totals = undefined -> computeEvolution
  // renvoie {} -> la fleche/% disparait).
  const isComparable = arePeriodsComparable(data, previousData);

  const previousWidgetTotals = isComparable
    ? previousData?.reduce(
        (acc, curr) => {
          acc.totalTurnover += curr.totalTurnover;
          acc.realHours += curr.realHours;
          acc.totalSalaryCost += curr.totalSalaryCost;
          acc.plannedSalaryCost += curr.plannedSalaryCost ?? 0;
          return acc;
        },
        { totalTurnover: 0, realHours: 0, totalSalaryCost: 0, plannedSalaryCost: 0 },
      )
    : undefined;

  const previousProductivityValues = isComparable
    ? (previousData ?? [])
        .map((d: any) => Number(d.productivityRaw ?? d.productivity))
        .filter((p: number) => Number.isFinite(p) && p > 0)
    : [];
  const previousAvgProductivity =
    previousProductivityValues.length > 0
      ? Math.round((previousProductivityValues.reduce((a, b) => a + b, 0) / previousProductivityValues.length) * 100) /
        100
      : 0;

  const previousTotals = isComparable
    ? {
        ...(previousWidgetTotals ?? { totalTurnover: 0, realHours: 0, totalSalaryCost: 0, plannedSalaryCost: 0 }),
        productivity: previousAvgProductivity,
        ratio:
          previousWidgetTotals && previousWidgetTotals.totalTurnover > 0
            ? (previousWidgetTotals.totalSalaryCost / previousWidgetTotals.totalTurnover) * 100
            : 0,
        plannedRatio:
          previousWidgetTotals && previousWidgetTotals.totalTurnover > 0
            ? (previousWidgetTotals.plannedSalaryCost / previousWidgetTotals.totalTurnover) * 100
            : 0,
      }
    : undefined;

  const idFieldForAccountLevel =
    accountLevel === 'account' ? 'accountId' : accountLevel === 'department' ? 'departmentId' : 'sectionId';

  // Champ compare (reel <-> previsionnel) : on trace les deux bases sur la meme
  // periode au lieu de comparer a l'annee precedente.
  const comparison = COMPARISON_GRAPH_FIELDS[graphFieldDisplay];

  const graphData = getSeriesByEntity(
    data,
    accountLevel,
    idFieldForAccountLevel,
    comparison ? comparison.real : graphFieldDisplay,
  );
  const plannedGraphData = comparison
    ? getSeriesByEntity(data, accountLevel, idFieldForAccountLevel, comparison.planned)
    : undefined;

  // graphData de la periode N-1, structure identique. Sert a tracer une
  // 2eme courbe en pointille (meme couleur) pour comparer visuellement.
  const previousGraphData =
    isComparable && !comparison
      ? getSeriesByEntity(previousData, accountLevel, idFieldForAccountLevel, graphFieldDisplay)
      : undefined;
  const widgetTotals = data?.reduce(
    (acc, curr) => {
      acc.totalTurnover += curr.totalTurnover;
      acc.realHours += curr.realHours;
      acc.totalSalaryCost += curr.totalSalaryCost;
      acc.plannedSalaryCost += curr.plannedSalaryCost ?? 0;
      return acc;
    },
    {
      totalTurnover: 0,
      realHours: 0,
      totalSalaryCost: 0,
      plannedSalaryCost: 0,
    },
  );

  // Productivite widget = AVG des productivites de toutes les rows du tableau,
  // alignee sur le widget UI Manage Hours "Productivite moyenne".
  // On utilise productivityRaw (non arrondie) pour le calcul AVG, et on arrondit
  // seulement le resultat final → plus precis que d'utiliser les valeurs deja arrondies.
  const productivityValues = (data ?? [])
    .map((d: any) => Number(d.productivityRaw ?? d.productivity))
    .filter((p: number) => Number.isFinite(p) && p > 0);
  const avgProductivity =
    productivityValues.length > 0
      ? Math.round((productivityValues.reduce((a, b) => a + b, 0) / productivityValues.length) * 100) / 100
      : 0;

  const widgetData = {
    ...(widgetTotals ?? { totalTurnover: 0, realHours: 0, totalSalaryCost: 0, plannedSalaryCost: 0 }),
    productivity: avgProductivity,
  };

  // Les deux ratios partagent le meme denominateur : seul le numerateur change,
  // donc leur difference se lit directement comme un depassement de budget.
  const ratio = widgetData.totalTurnover > 0 ? (widgetData.totalSalaryCost / widgetData.totalTurnover) * 100 : 0;
  const plannedRatio =
    widgetData.totalTurnover > 0 ? (widgetData.plannedSalaryCost / widgetData.totalTurnover) * 100 : 0;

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
    // Declare explicitement pour pouvoir ajouter une entree qui n'est pas une
    // colonne du tableau : le graphique compare, qui superpose les deux bases.
    graphFieldOptions: [
      { label: t('smart-analytics.productivity.fields.productivity'), value: 'productivity' },
      { label: t('smart-analytics.productivity.fields.turnover'), value: 'totalTurnover' },
      { label: t('smart-analytics.productivity.fields.hours'), value: 'realHours' },
      { label: t('smart-analytics.productivity.fields.salary-cost'), value: 'totalSalaryCost' },
      { label: t('smart-analytics.productivity.fields.average-salary-cost'), value: 'averageSalaryCost' },
      {
        label: t('smart-analytics.productivity.fields.average-cost-ration-percentage'),
        value: 'averageCostRatioPercentage',
      },
      { label: t('smart-analytics.productivity.fields.planned-salary-cost'), value: 'plannedSalaryCost' },
      {
        label: t('smart-analytics.productivity.fields.planned-cost-ratio-percentage'),
        value: 'plannedCostRatioPercentage',
      },
      {
        label: t('smart-analytics.productivity.fields.cost-ratio-gap-percentage'),
        value: 'costRatioGapPercentage',
      },
      {
        label: t('smart-analytics.productivity.fields.salary-cost-comparison'),
        value: SALARY_COST_COMPARISON_FIELD,
        tooltip: t('smart-analytics.productivity.fields.salary-cost-comparison-tooltip'),
      },
    ],
    widgets: [
      {
        value: formatPrice(widgetData?.totalTurnover || 0, undefined, 0),
        label: t('smart-analytics.productivity.widgets.turnover'),
        description: t('smart-analytics.productivity.widgets.turnover-description'),
        previousValueLabel: previousTotals ? formatPrice(previousTotals.totalTurnover, undefined, 0) : undefined,
        ...computeEvolution(widgetData?.totalTurnover ?? 0, previousTotals?.totalTurnover ?? 0, 'up'),
      },
      {
        value: minutesToHoursAndMinutes2(widgetData?.realHours || 0),
        label: t('smart-analytics.productivity.widgets.hours'),
        description: t('smart-analytics.productivity.widgets.hours-description'),
        previousValueLabel: previousTotals ? minutesToHoursAndMinutes2(previousTotals.realHours) : undefined,
        ...computeEvolution(widgetData?.realHours ?? 0, previousTotals?.realHours ?? 0, 'up'),
      },
      {
        value: formatPrice(widgetData?.totalSalaryCost || 0, undefined, 2),
        label: t('smart-analytics.productivity.widgets.salary'),
        description: t('smart-analytics.productivity.widgets.salary-description'),
        previousValueLabel: previousTotals ? formatPrice(previousTotals.totalSalaryCost, undefined, 2) : undefined,
        ...computeEvolution(widgetData?.totalSalaryCost ?? 0, previousTotals?.totalSalaryCost ?? 0, 'down'),
      },
      {
        value: `${ratio.toFixed(2)}%`,
        label: t('smart-analytics.productivity.widgets.ratio'),
        description: t('smart-analytics.productivity.widgets.ratio-description'),
        previousValueLabel: previousTotals ? `${previousTotals.ratio.toFixed(2)}%` : undefined,
        ...computeEvolution(ratio, previousTotals?.ratio ?? 0, 'down'),
      },
      {
        value: `${plannedRatio.toFixed(2)}%`,
        label: t('smart-analytics.productivity.widgets.planned-ratio'),
        description: t('smart-analytics.productivity.widgets.planned-ratio-description'),
        previousValueLabel: previousTotals ? `${previousTotals.plannedRatio.toFixed(2)}%` : undefined,
        ...computeEvolution(plannedRatio, previousTotals?.plannedRatio ?? 0, 'down'),
      },
      {
        value: `${widgetData?.productivity || 0}`,
        label: t('smart-analytics.productivity.widgets.productivity'),
        description: t('smart-analytics.productivity.widgets.productivity-description'),
        previousValueLabel: previousTotals ? `${previousTotals.productivity}` : undefined,
        ...computeEvolution(widgetData?.productivity ?? 0, previousTotals?.productivity ?? 0, 'up'),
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
          title: t('smart-analytics.productivity.fields.productivity'),
          dataIndex: 'productivity',
          sorter: (a: any, b: any) => a.productivity - b.productivity,
        },
        {
          title: t('smart-analytics.productivity.fields.turnover'),
          dataIndex: 'totalTurnover',
          sorter: (a: any, b: any) => a.totalTurnover - b.totalTurnover,
          render: (text: number) => formatPrice(text, undefined, 0),
        },
        {
          title: t('smart-analytics.productivity.fields.hours'),
          dataIndex: 'realHours',
          sorter: (a: any, b: any) => a.realHours - b.realHours,
          render: (text: number) => minutesToHoursAndMinutes2(text || 0),
        },
        {
          title: t('smart-analytics.productivity.fields.salary-cost'),
          dataIndex: 'totalSalaryCost',
          sorter: (a: any, b: any) => a.totalSalaryCost - b.totalSalaryCost,
          render: (text: number) => formatPrice(text, undefined, 2),
        },
        {
          title: t('smart-analytics.productivity.fields.average-salary-cost'),
          dataIndex: 'averageSalaryCost',
          sorter: (a: any, b: any) => a.averageSalaryCost - b.averageSalaryCost,
          render: (text: number) => formatPrice(text, undefined, 2),
        },
        {
          title: t('smart-analytics.productivity.fields.average-cost-ration-percentage'),
          dataIndex: 'averageCostRatioPercentage',
          sorter: (a: any, b: any) => a.averageCostRatioPercentage - b.averageCostRatioPercentage,
          render: (text: number) => `${text}%`,
        },
        {
          title: t('smart-analytics.productivity.fields.planned-salary-cost'),
          dataIndex: 'plannedSalaryCost',
          sorter: (a: any, b: any) => a.plannedSalaryCost - b.plannedSalaryCost,
          render: (text: number) => formatPrice(text ?? 0, undefined, 2),
        },
        {
          title: t('smart-analytics.productivity.fields.planned-cost-ratio-percentage'),
          dataIndex: 'plannedCostRatioPercentage',
          sorter: (a: any, b: any) => a.plannedCostRatioPercentage - b.plannedCostRatioPercentage,
          render: (text: number) => `${text ?? 0}%`,
        },
        {
          title: t('smart-analytics.productivity.fields.cost-ratio-gap-percentage'),
          dataIndex: 'costRatioGapPercentage',
          sorter: (a: any, b: any) => a.costRatioGapPercentage - b.costRatioGapPercentage,
          render: (text: number) => {
            const gap = text ?? 0;
            return (
              <span style={{ color: gap > 0 ? colors.red : gap < 0 ? colors.green : undefined }}>
                {`${gap > 0 ? '+' : ''}${gap}%`}
              </span>
            );
          },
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

        // Champ compare : une courbe pleine pour le reel, une pointillee pour le
        // previsionnel, quelle que soit celle qui a ete choisie dans le menu.
        if (comparison && plannedGraphData) {
          return [
            {
              label: `${nameByIds[key]} (${t('smart-analytics.basis.real')})`,
              data: graphData[key],
              borderColor: color,
              backgroundColor: color,
            },
            {
              label: `${nameByIds[key]} (${t('smart-analytics.basis.planned')})`,
              data: plannedGraphData[key],
              borderColor: color,
              backgroundColor: color,
              borderDash: [2, 3],
              borderWidth: 1,
            },
          ];
        }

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
        // Pointille fin meme couleur pour le N-1, aligne sur les memes labels
        // X que la periode courante (truncate si N-1 a plus de records).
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
