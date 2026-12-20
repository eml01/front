import React, { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import {
  CategoryScale,
  Chart as ChartJS,
  ChartOptions,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import moment from 'moment';
import { CounterWeek } from '../types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

interface Props {
  className?: string;
  weeks: CounterWeek[];
}

const MINUTES_PER_HOUR = 60;

const PURPLE = '#7C3AED';
const ADJUST_ORANGE = '#F59E0B';

const ExtraHoursEvolutionChart: React.FC<Props> = ({ className, weeks }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });

  const { labels, totalsH, adjustedFlags } = useMemo(() => {
    const sorted = [...(weeks || [])]
      .filter((w) => w && w.total !== null && w.total !== undefined)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    const lbls: string[] = [];
    const totals: number[] = [];
    const adjusted: boolean[] = [];
    let previousYear: number | null = null;

    sorted.forEach((w) => {
      const showYear = previousYear !== null && w.year !== previousYear;
      previousYear = w.year;
      lbls.push(
        w.period === 'month'
          ? moment(w.start).format(showYear ? 'MMM YY' : 'MMM')
          : showYear
          ? `${t('SCHEDULE.WEEK_FIRST_LETTER')}${w.week} '${`${w.year}`.slice(2)}`
          : `${t('SCHEDULE.WEEK_FIRST_LETTER')}${w.week}`,
      );
      const effectiveMinutes = w.adjust ? Math.round(Number(w.adjust.value)) : w.total;
      totals.push(effectiveMinutes / MINUTES_PER_HOUR);
      adjusted.push(!!w.adjust);
    });

    return { labels: lbls, totalsH: totals, adjustedFlags: adjusted };
  }, [weeks, t]);

  const data = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: t('EXTRA_HOURS.CHART_LEGEND_TOTAL'),
          data: totalsH,
          borderColor: PURPLE,
          backgroundColor: 'rgba(124, 58, 237, 0.12)',
          borderWidth: 2.5,
          pointRadius: adjustedFlags.map((a) => (a ? 5 : 3)),
          pointBackgroundColor: adjustedFlags.map((a) => (a ? ADJUST_ORANGE : PURPLE)),
          pointBorderColor: '#fff',
          pointBorderWidth: 1.5,
          tension: 0.25,
          spanGaps: false,
          fill: true,
        },
      ],
    }),
    [labels, totalsH, adjustedFlags, t],
  );

  const options: ChartOptions<'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 12, left: 2, right: 8, bottom: 4 },
      },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        // The legend is rendered as a single custom row below the chart so the
        // adjustment item can sit next to the dataset item.
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const v = ctx.raw as number | null;
              if (v === null || v === undefined) {
                return `${ctx.dataset.label}: —`;
              }
              const sign = v > 0 ? '+' : '';
              const adjustSuffix = adjustedFlags[ctx.dataIndex] ? ` (${t('EXTRA_HOURS.CHART_TOOLTIP_ADJUSTED')})` : '';
              return `${ctx.dataset.label}: ${sign}${v.toFixed(2)}h${adjustSuffix}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxRotation: 45,
            autoSkip: true,
            maxTicksLimit: 26,
            font: { size: 11 },
          },
        },
        y: {
          grid: { color: 'rgba(15, 23, 42, 0.06)' },
          ticks: {
            // Auto-generated tick steps can carry float noise (1.8000000000000003);
            // round to 2 decimals and drop trailing zeros.
            callback: (value) => `${parseFloat(Number(value).toFixed(2))}h`,
            font: { size: 11 },
          },
        },
      },
    }),
    [adjustedFlags, t],
  );

  const hasAdjustments = adjustedFlags.some(Boolean);

  if (labels.length < 2) {
    return null;
  }

  return (
    <div className={className}>
      <div className="extra-hours-chart-canvas-wrap">
        <Line data={data} options={options} />
      </div>
      <div className="extra-hours-chart-legend-extra">
        <span className="extra-hours-chart-legend-item">
          <span className="extra-hours-chart-legend-swatch total" />
          {t('EXTRA_HOURS.CHART_LEGEND_TOTAL')}
        </span>
        {hasAdjustments && (
          <span className="extra-hours-chart-legend-item">
            <span className="extra-hours-chart-legend-swatch adjust" />
            {t('EXTRA_HOURS.CHART_LEGEND_ADJUSTMENT')}
          </span>
        )}
      </div>
    </div>
  );
};

export default styled(ExtraHoursEvolutionChart)`
  margin-bottom: 24px;

  .extra-hours-chart-canvas-wrap {
    height: 260px;
    position: relative;
  }
  .extra-hours-chart-legend-extra {
    display: flex;
    justify-content: center;
    margin-top: 8px;
    font-size: 12px;
    color: rgba(0, 0, 0, 0.65);
    align-items: center;
    gap: 24px;
  }
  .extra-hours-chart-legend-item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .extra-hours-chart-legend-swatch {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1.5px solid #fff;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.15);

    &.total {
      background: ${PURPLE};
    }
    &.adjust {
      background: ${ADJUST_ORANGE};
    }
  }
`;
