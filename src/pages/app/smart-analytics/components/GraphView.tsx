import React, { FC, useEffect, useState } from 'react';
import styled from 'styled-components';
import { Bar, Line } from 'react-chartjs-2';
import { Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { PASTEL_COLORS } from '../utils';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, LineElement, PointElement, BarElement, Filler, Title, Tooltip, Legend);

type ChartType = 'area' | 'line' | 'bar' | 'bar-stacked';

const CHART_TYPE_STORAGE_PREFIX = 'smart-analytics-chart-type-';

const chartTypeStorageKey = (tab?: string) => `${CHART_TYPE_STORAGE_PREFIX}${tab ?? 'default'}`;

const readStoredChartType = (tab?: string, defaultType: ChartType = 'line'): ChartType => {
  if (typeof window === 'undefined') return defaultType;
  const v = window.localStorage.getItem(chartTypeStorageKey(tab)) as ChartType | null;
  return v && ['area', 'line', 'bar', 'bar-stacked'].includes(v) ? v : defaultType;
};

const HIDDEN_LABELS_STORAGE_PREFIX = 'smart-analytics-hidden-labels-';

const readStoredHiddenLabels = (tab?: string): string[] => {
  if (typeof window === 'undefined' || !tab) return [];
  try {
    const raw = window.localStorage.getItem(HIDDEN_LABELS_STORAGE_PREFIX + tab);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => typeof l === 'string') : [];
  } catch {
    return [];
  }
};

type FieldOption = {
  label: string;
  value: string;
};

type SecondaryAxisOption = {
  value: string;
  label: string;
  data: number[];
  suffix?: string;
};

type GraphViewProps = {
  data: {
    labels?: string[];
    datasets: {
      label: string;
      data: number[];
      borderColor?: string;
      backgroundColor?: string;
      borderDash?: number[];
      yAxisID?: string;
      tooltipSuffix?: string;
      valueFormatter?: (value: number) => string;
    }[];
    secondaryAxisOptions?: SecondaryAxisOption[];
    // Si present, override le type de graph (l'utilisateur ne peut pas
    // changer via le select - on cache aussi le selecteur).
    forceChartType?: ChartType;
  };
  fieldOptions?: FieldOption[];
  selectedField?: string;
  onFieldChange?: (value: string) => void;
  hideFieldSelect?: boolean;
  tab?: string;
  defaultChartType?: ChartType;
  className?: string;
};

const SECONDARY_AXIS_COLOR = '#EF4444';
const SECONDARY_AXIS_BORDER_WIDTH = 3;
const SECONDARY_AXIS_ZERO_LINE_COLOR = 'rgba(239, 68, 68, 0.35)';

const GraphView: FC<GraphViewProps> = ({ data, fieldOptions, selectedField, onFieldChange, hideFieldSelect, tab, defaultChartType, className }) => {
  const { t } = useTranslation();
  const [chartType, setChartType] = useState<ChartType>(() => readStoredChartType(tab, defaultChartType));

  // Re-resolve le chart type quand l'onglet change (chaque tab a son propre
  // stockage + son propre defaut).
  useEffect(() => {
    setChartType(readStoredChartType(tab, defaultChartType));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);
  const [hiddenLabels, setHiddenLabels] = useState<string[]>(() => readStoredHiddenLabels(tab));
  const [secondaryMetric, setSecondaryMetric] = useState<string | null>(null);

  // Reset/reload les labels caches quand on change d'onglet (productivite -> planning, etc.).
  useEffect(() => {
    setHiddenLabels(readStoredHiddenLabels(tab));
  }, [tab]);

  // Default : si l'onglet expose des secondaryAxisOptions, on selectionne la
  // 1re option par defaut (ex: 'Ecart' sur la vue CA prevu vs reel). Reset au
  // changement d'onglet pour ne pas garder une option qui n'existe plus.
  useEffect(() => {
    const firstOption = data.secondaryAxisOptions?.[0]?.value ?? null;
    setSecondaryMetric(firstOption);
  }, [tab, data.secondaryAxisOptions?.[0]?.value]);

  const handleChartTypeChange = (value: ChartType) => {
    setChartType(value);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(chartTypeStorageKey(tab), value);
    }
  };

  const toggleHiddenLabel = (label: string) => {
    setHiddenLabels((prev) => {
      const next = prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label];
      if (typeof window !== 'undefined' && tab) {
        window.localStorage.setItem(HIDDEN_LABELS_STORAGE_PREFIX + tab, JSON.stringify(next));
      }
      return next;
    });
  };

  // Construit le dataset secondaire si un metric est selectionne.
  const selectedSecondary = data.secondaryAxisOptions?.find((o) => o.value === secondaryMetric);
  const datasetsWithSecondary = [
    ...(data.datasets ?? []),
    ...(selectedSecondary
      ? [
          {
            label: selectedSecondary.label,
            data: selectedSecondary.data,
            borderColor: SECONDARY_AXIS_COLOR,
            backgroundColor: SECONDARY_AXIS_COLOR,
            yAxisID: 'y1',
            tooltipSuffix: selectedSecondary.suffix,
          },
        ]
      : []),
  ];

  const hasDualAxis = datasetsWithSecondary.some((ds) => ds.yAxisID === 'y1');
  const showLegend = datasetsWithSecondary.length > 1;
  // Si la data fournit un forceChartType, il prend le pas sur le choix user.
  const effectiveChartType = data.forceChartType ?? chartType;
  const isBar = effectiveChartType === 'bar' || effectiveChartType === 'bar-stacked';
  const isStacked = effectiveChartType === 'bar-stacked';
  const isArea = effectiveChartType === 'area';

  const chartData = {
    labels: data.labels,
    datasets: datasetsWithSecondary.map((ds, i: number) => {
      const color = ds.borderColor ?? PASTEL_COLORS[i % PASTEL_COLORS.length];
      const isSecondary = ds.yAxisID === 'y1';
      return {
        ...ds,
        borderColor: color,
        backgroundColor: isBar ? color : (ds.backgroundColor ?? color + '18'),
        borderWidth: isSecondary ? SECONDARY_AXIS_BORDER_WIDTH : (isBar ? 0 : 2.5),
        tension: 0.3,
        // Le dataset secondaire reste toujours en ligne (pas de fill ni barre)
        // pour rester lisible par dessus les autres series.
        fill: isSecondary ? false : isArea,
        type: isBar && isSecondary ? ('line' as const) : undefined,
        pointRadius: isBar && !isSecondary ? 0 : 3,
        pointHoverRadius: isBar && !isSecondary ? 0 : 6,
        pointBackgroundColor: color,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        stack: isStacked && !isSecondary ? 'stack-1' : undefined,
        hidden: hiddenLabels.includes(ds.label),
      };
    }),
  };

  const ChartComponent = isBar ? Bar : Line;

  const chartTypeOptions = [
    { label: t('smart-analytics.chart-types.area', { defaultValue: 'Aires' }), value: 'area' },
    { label: t('smart-analytics.chart-types.line', { defaultValue: 'Lignes' }), value: 'line' },
    { label: t('smart-analytics.chart-types.bar', { defaultValue: 'Barres' }), value: 'bar' },
    { label: t('smart-analytics.chart-types.bar-stacked', { defaultValue: 'Barres empilées' }), value: 'bar-stacked' },
  ];

  return (
    <div className={className}>
      <div className={'graph-header'}>
        {!data.forceChartType && (
          <Select
            size={'small'}
            value={chartType}
            onChange={handleChartTypeChange}
            options={chartTypeOptions}
            className={'field-select chart-type-select'}
            dropdownMatchSelectWidth={false}
          />
        )}
        {data.secondaryAxisOptions && data.secondaryAxisOptions.length > 0 && (
          <Select
            size={'small'}
            value={secondaryMetric}
            onChange={(v) => setSecondaryMetric(v ?? null)}
            options={data.secondaryAxisOptions.map((o) => ({ value: o.value, label: o.label }))}
            className={'field-select secondary-axis-select'}
            placeholder={t('smart-analytics.SECONDARY_AXIS_PLACEHOLDER', { defaultValue: 'Axe secondaire' })}
            allowClear
            dropdownMatchSelectWidth={false}
          />
        )}
        {!hideFieldSelect && fieldOptions && onFieldChange && (
          <Select
            size={'small'}
            value={selectedField}
            onChange={onFieldChange}
            options={fieldOptions}
            className={'field-select'}
            dropdownMatchSelectWidth={false}
          />
        )}
      </div>
      <div className={'chart-container'}>
        <ChartComponent
          data={chartData as any}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
              mode: 'index',
              intersect: false,
            },
            font: {
              family: 'Poppins',
            },
            scales: {
              x: {
                stacked: isStacked,
                ticks: {
                  maxTicksLimit: 12,
                  font: { size: 11 },
                  color: '#9CA3AF',
                },
                grid: {
                  display: false,
                },
              },
              y: {
                position: 'left',
                stacked: isStacked,
                ticks: {
                  maxTicksLimit: 6,
                  font: { size: 11 },
                  color: '#9CA3AF',
                  callback: (value) => {
                    // Si un des datasets de l'axe principal a un valueFormatter,
                    // on l'utilise pour l'axe (cas durations -> h:mm).
                    const fmt = data.datasets.find((d) => d.valueFormatter && d.yAxisID !== 'y1')?.valueFormatter;
                    if (fmt) return fmt(Number(value));
                    return (value as number) >= 1000 || (value as number) <= -1000
                      ? `${(value as number) / 1000}k`
                      : value;
                  },
                },
                grid: {
                  color: '#F3F4F6',
                  drawTicks: false,
                },
              },
              ...(hasDualAxis
                ? {
                    y1: {
                      position: 'right' as const,
                      ticks: {
                        maxTicksLimit: 6,
                        font: { size: 11 },
                        color: '#9CA3AF',
                        callback: (value: string | number) =>
                          (value as number) >= 1000 || (value as number) <= -1000
                            ? `${(value as number) / 1000}k`
                            : value,
                      },
                      grid: {
                        // Affiche uniquement la ligne du zero (rouge clair, 1px)
                        // pour bien visualiser le passage en ecart positif/negatif.
                        drawOnChartArea: true,
                        color: (ctx: any) =>
                          ctx?.tick?.value === 0 ? SECONDARY_AXIS_ZERO_LINE_COLOR : 'transparent',
                        lineWidth: (ctx: any) => (ctx?.tick?.value === 0 ? 1 : 0),
                      },
                      border: {
                        display: false,
                      },
                    },
                  }
                : {}),
            },
            plugins: {
              legend: {
                display: showLegend,
                position: 'bottom',
                labels: {
                  usePointStyle: true,
                  pointStyle: 'circle',
                  boxWidth: 8,
                  boxHeight: 8,
                  padding: 20,
                  font: {
                    size: 12,
                    weight: 'bold',
                  },
                },
                onClick: (_evt: any, legendItem: any) => {
                  const label = legendItem?.text;
                  if (typeof label === 'string') {
                    toggleHiddenLabel(label);
                  }
                },
              },
              tooltip: {
                backgroundColor: '#1F2937',
                titleFont: { size: 12 },
                bodyFont: { size: 12 },
                padding: 12,
                cornerRadius: 8,
                displayColors: showLegend,
                boxPadding: 4,
                callbacks: {
                  label: (ctx) => {
                    const ds = data.datasets[ctx.datasetIndex];
                    const suffix = ds?.tooltipSuffix ?? '';
                    const label = showLegend ? `${ctx.dataset.label}: ` : '';
                    const formatted = ds?.valueFormatter
                      ? ds.valueFormatter(Number(ctx.parsed.y))
                      : `${ctx.formattedValue}${suffix}`;
                    return `${label}${formatted}`;
                  },
                },
              },
            },
          }}
        />
      </div>
    </div>
  );
};

export const GraphViewStyled = styled(GraphView)`
  background: white;
  border-radius: 12px;
  border: 1px solid #E5E7EB;
  padding: 16px 20px;

  .graph-header {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-bottom: 8px;

    .field-select {
      min-width: 180px;

      .ant-select-selector {
        border-radius: 8px !important;
        border-color: #E5E7EB !important;
        font-size: 13px;
      }
    }

    .chart-type-select {
      min-width: 140px;
    }
  }

  .chart-container {
    height: 280px;
    position: relative;
  }
`;
