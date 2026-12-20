import React from 'react';
import { formatPrice } from '@/utils';
import { useTranslation } from 'react-i18next';
import { useFetchSmartAnalytics } from './index';
import {
  arePeriodsComparable,
  computeEvolution,
  formatPeriod,
  getPreviousPeriod,
  PASTEL_COLORS,
} from '../utils';
import { AccountLevel, DataType, DateLevel, V4LabourCostMixResponse } from '../types';

type AggregatedType = { id: string; label: string; cost: number };

const aggregateEmployeeTypes = (data?: V4LabourCostMixResponse): AggregatedType[] => {
  const map: Record<string, AggregatedType> = {};
  data?.forEach((period: any) => {
    period.employeeTypes?.forEach((et: any) => {
      const id = String(et.employeeType ?? '0');
      if (!map[id]) {
        map[id] = { id, label: et.employeeTypeLabel ?? 'Autre', cost: 0 };
      }
      map[id].cost += Number(et.labourCost) || 0;
    });
  });
  return Object.values(map).sort((a, b) => b.cost - a.cost);
};

export const useLabourCostMix = (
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
  const { data, loading } = useFetchSmartAnalytics<V4LabourCostMixResponse>(
    'labourCostMix',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode N-1 pour calculer l'evolution.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4LabourCostMixResponse>(
    'labourCostMix',
    previous.startDate,
    previous.endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  const isComparable = arePeriodsComparable(data, previousData);

  // Aggregation par employee type sur toute la periode (et N-1 si comparable).
  const currentTypes = aggregateEmployeeTypes(data);
  const previousTypes = isComparable ? aggregateEmployeeTypes(previousData) : [];

  const totalCost = currentTypes.reduce((sum, t) => sum + t.cost, 0);
  const previousTotalCost = previousTypes.reduce((sum, t) => sum + t.cost, 0);

  const biggestCategory = currentTypes[0];
  const biggestCategoryShare = totalCost > 0 && biggestCategory
    ? Math.round((biggestCategory.cost / totalCost) * 1000) / 10
    : 0;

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
        value: formatPrice(totalCost, undefined, 0),
        label: t('smart-analytics.labour-cost-mix.widgets.total-cost'),
        description: t('smart-analytics.labour-cost-mix.widgets.total-cost-description'),
        previousValueLabel: isComparable ? formatPrice(previousTotalCost, undefined, 0) : undefined,
        ...computeEvolution(totalCost, previousTotalCost, 'down'),
      },
      {
        value: biggestCategory?.label ?? '-',
        label: t('smart-analytics.labour-cost-mix.widgets.biggest-category'),
        description: biggestCategory
          ? `${formatPrice(biggestCategory.cost, undefined, 0)} (${biggestCategoryShare}%)`
          : t('smart-analytics.labour-cost-mix.widgets.biggest-category-description'),
      },
      {
        value: `${currentTypes.length}`,
        label: t('smart-analytics.labour-cost-mix.widgets.categories-count'),
        description: t('smart-analytics.labour-cost-mix.widgets.categories-count-description'),
        previousValueLabel: isComparable ? `${previousTypes.length}` : undefined,
        ...computeEvolution(currentTypes.length, previousTypes.length, 'up'),
      },
    ],
    // Tableau pivot : 1 ligne par periode, top 6 employee_types en colonnes
    // (le reste agrege dans "Autres"). Chaque cellule = "€ (mix%)".
    tableData: (() => {
      const TOP_N = 6;
      const topTypes = currentTypes.slice(0, TOP_N);
      const otherTypes = currentTypes.slice(TOP_N);
      const hasOthers = otherTypes.length > 0;
      const otherTypeIds = new Set(otherTypes.map((t) => t.id));

      const columns: any[] = [
        {
          title: t('GLOBAL.PERIOD', { defaultValue: 'Période' }),
          dataIndex: 'name',
          width: '180px',
          defaultSortOrder: 'descend' as const,
          sorter: (a: any, b: any) => a.id?.localeCompare(b.id),
        },
        {
          title: t('GLOBAL.TOTAL', { defaultValue: 'Total' }),
          dataIndex: 'total',
          sorter: (a: any, b: any) => (a.total ?? 0) - (b.total ?? 0),
          render: (v: number) => formatPrice(v ?? 0, undefined, 0),
        },
        ...topTypes.map((type) => ({
          title: type.label,
          dataIndex: `type_${type.id}`,
          sorter: (a: any, b: any) => (a[`type_${type.id}`]?.cost ?? 0) - (b[`type_${type.id}`]?.cost ?? 0),
          render: (cell: { cost: number; mix: number } | undefined) =>
            cell && cell.cost > 0 ? `${formatPrice(cell.cost, undefined, 0)} (${cell.mix}%)` : '-',
        })),
        ...(hasOthers
          ? [
              {
                title: t('GLOBAL.OTHERS', { defaultValue: 'Autres' }),
                dataIndex: 'others',
                sorter: (a: any, b: any) => (a.others?.cost ?? 0) - (b.others?.cost ?? 0),
                render: (cell: { cost: number; mix: number } | undefined) =>
                  cell && cell.cost > 0 ? `${formatPrice(cell.cost, undefined, 0)} (${cell.mix}%)` : '-',
              },
            ]
          : []),
      ];

      const rows = data?.map((d: any) => {
        const periodTotal = Number(d.labourCost) || 0;
        const row: any = {
          id: d.period,
          name: formatPeriod(d.period, dateLevel, dateFormatForTableByDateLevel[dateLevel]),
          total: periodTotal,
        };

        topTypes.forEach((type) => {
          const found = d.employeeTypes?.find((et: any) => String(et.employeeType) === type.id);
          const cost = Number(found?.labourCost) || 0;
          const mix = periodTotal > 0 ? Math.round((cost / periodTotal) * 1000) / 10 : 0;
          row[`type_${type.id}`] = { cost, mix };
        });

        if (hasOthers) {
          const othersCost = (d.employeeTypes ?? [])
            .filter((et: any) => otherTypeIds.has(String(et.employeeType)))
            .reduce((sum: number, et: any) => sum + (Number(et.labourCost) || 0), 0);
          const othersMix = periodTotal > 0 ? Math.round((othersCost / periodTotal) * 1000) / 10 : 0;
          row.others = { cost: othersCost, mix: othersMix };
        }

        return row;
      });

      return { columns, data: rows };
    })(),
    // Datasets adaptes selon le graphFieldDisplay :
    //   - 'total' (ou vide) : 1 dataset par employee_type (barres empilees)
    //   - 'type_XXX' : 1 dataset = la categorie selectionnee (line chart)
    //   - 'others' : 1 dataset = somme des categories hors top 6 (line chart)
    graphData: (() => {
      const TOP_N = 6;
      const topTypes = currentTypes.slice(0, TOP_N);
      const otherTypes = currentTypes.slice(TOP_N);
      const otherTypeIds = new Set(otherTypes.map((t) => t.id));

      const labels = data?.map((d) => formatPeriod(d.period, dateLevel, dateFormatForGraphByDateLevel[dateLevel]));
      const isTotalView = !graphFieldDisplay || graphFieldDisplay === 'total';
      const isOthersView = graphFieldDisplay === 'others';
      const specificTypeId = graphFieldDisplay?.startsWith('type_') ? graphFieldDisplay.slice(5) : null;

      if (isTotalView) {
        // Toutes les categories en datasets stackes (barres empilees).
        const datasets = topTypes.map((type, i) => {
          const color = PASTEL_COLORS[i % PASTEL_COLORS.length];
          return {
            label: type.label,
            data:
              data?.map((period: any) => {
                const found = period.employeeTypes?.find((et: any) => String(et.employeeType) === type.id);
                return Number(found?.labourCost ?? 0);
              }) ?? [],
            borderColor: color,
            backgroundColor: color,
          };
        });
        if (otherTypes.length > 0) {
          const color = PASTEL_COLORS[TOP_N % PASTEL_COLORS.length];
          datasets.push({
            label: t('GLOBAL.OTHERS', { defaultValue: 'Autres' }),
            data:
              data?.map((period: any) =>
                (period.employeeTypes ?? [])
                  .filter((et: any) => otherTypeIds.has(String(et.employeeType)))
                  .reduce((sum: number, et: any) => sum + (Number(et.labourCost) || 0), 0),
              ) ?? [],
            borderColor: color,
            backgroundColor: color,
          });
        }
        return { labels, datasets, forceChartType: 'bar-stacked' as const };
      }

      // Vue category specifique : 1 seul dataset en line chart.
      if (specificTypeId) {
        const typeIndex = currentTypes.findIndex((t) => t.id === specificTypeId);
        const type = currentTypes[typeIndex];
        if (!type) return { labels, datasets: [], forceChartType: 'line' as const };
        const color = PASTEL_COLORS[(typeIndex >= 0 ? typeIndex : 0) % PASTEL_COLORS.length];
        return {
          labels,
          datasets: [
            {
              label: type.label,
              data:
                data?.map((period: any) => {
                  const found = period.employeeTypes?.find((et: any) => String(et.employeeType) === type.id);
                  return Number(found?.labourCost ?? 0);
                }) ?? [],
              borderColor: color,
              backgroundColor: color,
            },
          ],
          forceChartType: 'line' as const,
        };
      }

      if (isOthersView) {
        const color = PASTEL_COLORS[TOP_N % PASTEL_COLORS.length];
        return {
          labels,
          datasets: [
            {
              label: t('GLOBAL.OTHERS', { defaultValue: 'Autres' }),
              data:
                data?.map((period: any) =>
                  (period.employeeTypes ?? [])
                    .filter((et: any) => otherTypeIds.has(String(et.employeeType)))
                    .reduce((sum: number, et: any) => sum + (Number(et.labourCost) || 0), 0),
                ) ?? [],
              borderColor: color,
              backgroundColor: color,
            },
          ],
          forceChartType: 'line' as const,
        };
      }

      return { labels, datasets: [], forceChartType: 'bar-stacked' as const };
    })(),
  };
};
