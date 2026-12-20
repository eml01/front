import colors from '@/styles/colors';
import {
  BarElement,
  CategoryScale,
  ChartData,
  Chart as ChartJS,
  LinearScale,
  Title,
  Tooltip,
  TooltipItem,
  TooltipModel,
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import React, { FC, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { createPortal } from 'react-dom';
import styled from 'styled-components';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip);

type BarChartProps = {
  data: ChartData<'bar'>;
  labelRender?: ((item: TooltipItem<'bar'>) => string | JSX.Element) | null;
  className?: string;
  showDataLabels?: boolean;
  labelFormatter?: (value: number) => string;
};

const formatCompactValue = (value: number): string => {
  if (Math.abs(value) >= 1_000_000) return `€${(value / 1_000_000).toFixed(2).replace('.', ',')}M`;
  if (Math.abs(value) >= 1_000) return `€${(value / 1_000).toFixed(2).replace('.', ',')}k`;
  return `€${value}`;
};

const BarChart: FC<BarChartProps> = ({
  data,
  labelRender = (item) => `${item.formattedValue} €`,
  className,
  showDataLabels,
  labelFormatter,
}) => {
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    reverse: boolean;
    content: string | JSX.Element;
  } | null>(null);

  const customTooltipHandler = (context: { chart: ChartJS; tooltip: TooltipModel<'bar'> }) => {
    const tooltipModel = context.tooltip;
    if (tooltipModel.opacity === 0) {
      setTooltip(null);
      return;
    }

    const dataPoint = tooltipModel.dataPoints?.[0];
    if (!dataPoint) {
      return;
    }

    const chart = context.chart;
    const canvasRect = chart.canvas.getBoundingClientRect();
    const label = labelRender ? labelRender(dataPoint) : '';
    const x = canvasRect.left + tooltipModel.caretX;
    const y = canvasRect.top + tooltipModel.caretY;
    const reverse = dataPoint.dataIndex >= dataPoint.dataset.data.length - 4;

    if (tooltip?.x !== x && tooltip?.y !== y) {
      setTooltip({ x, y, reverse, content: label });
    }
  };

  return (
    <div className={className}>
      <Bar
        data={data}
        plugins={showDataLabels ? [ChartDataLabels] : []}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          font: {
            family: 'Poppins',
          },
          scales: {
            x: {
              ticks: {
                maxTicksLimit: 6,
              },
              grid: {
                display: false,
                borderColor: colors.greyLight,
              },
            },
            y: {
              beginAtZero: false,
              ticks: {
                maxTicksLimit: 6,
                callback: (value) => (value >= 1000 ? `${(value as number) / 1000}k` : value),
              },
              grid: {
                color: colors.greyLight,
                borderColor: colors.greyLight,
                drawTicks: false,
              },
            },
          },
          plugins: {
            legend: {
              display: false,
            },
            tooltip: {
              enabled: false,
              external: customTooltipHandler,
            },
            datalabels: showDataLabels
              ? {
                  anchor: 'end' as const,
                  align: 'top' as const,
                  color: '#1B2A4A',
                  font: { family: 'Poppins', size: 11, weight: 'bold' as const },
                  formatter: (value: number) => (labelFormatter ?? formatCompactValue)(value),
                }
              : { display: false },
          },
        }}
      />
      {tooltip &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: tooltip.y + 10,
              left: tooltip.x + 10,
              transform: tooltip.reverse ? 'translateX(-100%)' : '',
              backgroundColor: 'hsl(0, 0%, 15%)',
              border: '1px solid hsl(0, 0%, 30%)',
              color: 'white',
              padding: '10px 15px',
              borderRadius: 4,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 9999,
              fontSize: '12px',
              userSelect: 'none',
            }}
          >
            {tooltip.content}
          </div>,
          document.body,
        )}
    </div>
  );
};

const BarChartStyled = styled(BarChart)`
  min-height: 250px;
`;

export default BarChartStyled;
