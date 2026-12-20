import React, { FC, useState } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { Line } from 'react-chartjs-2';
import { createPortal } from 'react-dom';
import {
  CategoryScale,
  Chart as ChartJS,
  ChartData,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  TooltipItem,
  TooltipModel,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

type LineChartProps = {
  data: ChartData<'line'>;
  labelRender?: ((item: TooltipItem<'line'>) => string | JSX.Element) | null;
  className?: string;
};

const LineChart: FC<LineChartProps> = ({ data, labelRender, className }) => {
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    reverse: boolean;
    content: string | JSX.Element;
  } | null>(null);

  const customTooltipHandler = (context: { chart: ChartJS; tooltip: TooltipModel<'line'> }) => {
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
      <Line
        data={data}
        plugins={[ChartDataLabels]}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          font: {
            family: 'Poppins',
          },
          interaction: {
            intersect: false,
            mode: 'index'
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
            datalabels: {
              display: false,
            },
            tooltip: {
              enabled: false,
              external: customTooltipHandler,
            },
          },
        }}
      />
      {tooltip &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: tooltip.y + 10,
              left: tooltip.x,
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

const LineChartStyled = styled(LineChart)`
  min-height: 250px;
`;

export default LineChartStyled;
